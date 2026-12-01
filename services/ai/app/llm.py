"""LLM access for Anthropic and Gemini, plus deterministic fixtures for local dev and E2E tests."""

import logging
from typing import Any, Literal, Protocol, TypeVar

import anthropic
import httpx2
from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types
from pydantic import BaseModel, ValidationError

from . import fakes
from .config import Settings

log = logging.getLogger(__name__)

T = TypeVar("T", bound=BaseModel)
Effort = Literal["low", "medium", "high", "xhigh", "max"]
_GEMINI_SCHEMA_CONSTRAINTS = {
    "maxItems",
    "minItems",
    "pattern",
}


def _gemini_response_schema(model: type[BaseModel]) -> dict[str, Any]:
    def simplify(value: Any) -> None:
        if isinstance(value, dict):
            for key in list(value):
                if key in _GEMINI_SCHEMA_CONSTRAINTS:
                    del value[key]
                else:
                    simplify(value[key])
        elif isinstance(value, list):
            for child in value:
                simplify(child)

    schema = model.model_json_schema()
    simplify(schema)
    return schema


class LLMError(Exception):
    def __init__(self, message: str, *, retryable: bool) -> None:
        super().__init__(message)
        self.retryable = retryable


class LLM(Protocol):
    model: str

    async def generate(
        self,
        *,
        task: str,
        system: str,
        prompt: str,
        output: type[T],
        effort: Effort,
        max_tokens: int,
        context: BaseModel,
    ) -> T: ...


class AnthropicLLM:
    def __init__(self, settings: Settings) -> None:
        self.model = settings.ai_model
        self._fallbacks = settings.ai_fallbacks
        self._client = anthropic.AsyncAnthropic(api_key=settings.anthropic_api_key or None, max_retries=2)

    async def generate(
        self,
        *,
        task: str,
        system: str,
        prompt: str,
        output: type[T],
        effort: Effort,
        max_tokens: int,
        context: BaseModel,
    ) -> T:
        extra: dict[str, Any] = {}
        if self._fallbacks:
            # On a policy decline the API re-runs the request on a fallback model inside the same call.
            extra = {
                "extra_headers": {"anthropic-beta": "server-side-fallback-2026-07-01"},
                "extra_body": {"fallbacks": "default"},
            }
        try:
            response = await self._client.messages.parse(
                model=self.model,
                max_tokens=max_tokens,
                system=system,
                messages=[{"role": "user", "content": prompt}],
                output_config={"effort": effort},
                output_format=output,
                **extra,
            )
        except ValidationError as e:
            raise LLMError(f"{task}: output failed validation: {e}", retryable=True) from e
        except anthropic.RateLimitError as e:
            raise LLMError(f"{task}: rate limited", retryable=True) from e
        except anthropic.APIStatusError as e:
            raise LLMError(f"{task}: API error {e.status_code}", retryable=e.status_code >= 500) from e
        except anthropic.APIConnectionError as e:
            raise LLMError(f"{task}: connection error", retryable=True) from e

        if response.stop_reason == "refusal":
            raise LLMError(f"{task}: request declined", retryable=False)
        if response.stop_reason == "max_tokens":
            raise LLMError(f"{task}: output truncated at max_tokens", retryable=True)
        if response.parsed_output is None:
            raise LLMError(f"{task}: no structured output", retryable=True)
        log.info("llm %s ok in=%s out=%s", task, response.usage.input_tokens, response.usage.output_tokens)
        return response.parsed_output


class GeminiLLM:
    def __init__(self, settings: Settings) -> None:
        self.model = settings.gemini_model
        self._client = genai.Client(api_key=settings.gemini_api_key or None)

    async def generate(
        self,
        *,
        task: str,
        system: str,
        prompt: str,
        output: type[T],
        effort: Effort,
        max_tokens: int,
        context: BaseModel,
    ) -> T:
        try:
            response = await self._client.aio.models.generate_content(
                model=self.model,
                contents=prompt,
                config=genai_types.GenerateContentConfig(
                    system_instruction=system,
                    max_output_tokens=max_tokens,
                    response_mime_type="application/json",
                    response_json_schema=_gemini_response_schema(output),
                ),
            )
        except genai_errors.APIError as e:
            code = e.code
            retryable = code in (408, 429) or code >= 500
            message = "rate limited" if code == 429 else f"API error {code}" if code else "API request failed"
            raise LLMError(f"{task}: Gemini {message}", retryable=retryable) from e
        except genai_errors.UnknownApiResponseError as e:
            raise LLMError(f"{task}: invalid Gemini API response", retryable=True) from e
        except (httpx2.TimeoutException, httpx2.ConnectError) as e:
            raise LLMError(f"{task}: Gemini connection error", retryable=True) from e

        feedback = response.prompt_feedback
        if feedback and feedback.block_reason:
            raise LLMError(f"{task}: request declined", retryable=False)
        if response.candidates and response.candidates[0].finish_reason in (
            genai_types.FinishReason.SAFETY,
            genai_types.FinishReason.PROHIBITED_CONTENT,
        ):
            raise LLMError(f"{task}: request declined", retryable=False)

        try:
            text = response.text
        except ValueError as e:
            raise LLMError(f"{task}: no structured output", retryable=True) from e
        if not text:
            raise LLMError(f"{task}: no structured output", retryable=True)
        try:
            parsed = output.model_validate_json(text)
        except ValidationError as e:
            raise LLMError(f"{task}: output failed validation: {e}", retryable=True) from e

        usage = response.usage_metadata
        if usage:
            log.info("llm %s ok in=%s out=%s", task, usage.prompt_token_count, usage.candidates_token_count)
        return parsed


class FakeLLM:
    model = "fake"

    async def generate(
        self,
        *,
        task: str,
        system: str,
        prompt: str,
        output: type[T],
        effort: Effort,
        max_tokens: int,
        context: BaseModel,
    ) -> T:
        return output.model_validate(fakes.respond(task, context))


def build_llm(settings: Settings) -> LLM:
    if settings.ai_mode == "fake":
        return FakeLLM()
    if settings.ai_provider == "gemini":
        return GeminiLLM(settings)
    return AnthropicLLM(settings)
