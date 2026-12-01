from types import SimpleNamespace
from typing import Any
from unittest.mock import AsyncMock

import pytest
from google.genai import errors as genai_errors
from pydantic import BaseModel, Field

from app.config import Settings
from app.llm import AnthropicLLM, GeminiLLM, LLMError, build_llm


class Result(BaseModel):
    value: int


class ConstrainedResult(BaseModel):
    slug: str = Field(pattern=r"^[a-z0-9-]+$", max_length=60)
    values: list[int] = Field(min_length=2, max_length=8)
    score: int = Field(ge=1, le=100)


def response(text: str | None, *, prompt_feedback: Any = None) -> SimpleNamespace:
    return SimpleNamespace(
        text=text,
        usage_metadata=None,
        prompt_feedback=prompt_feedback,
        candidates=[],
    )


def settings(**overrides: Any) -> Settings:
    values = {
        "ai_mode": "live",
        "anthropic_api_key": "test-key",
        "gemini_api_key": "test-gemini-key",
        **overrides,
    }
    return Settings(_env_file=None, ai_service_secret="test-secret", **values)


def test_build_llm_keeps_anthropic_as_default() -> None:
    assert isinstance(build_llm(settings()), AnthropicLLM)


def test_build_llm_selects_gemini() -> None:
    assert isinstance(build_llm(settings(ai_provider="gemini")), GeminiLLM)


async def test_gemini_uses_structured_output_and_validates_result(monkeypatch: pytest.MonkeyPatch) -> None:
    generate_content = AsyncMock(return_value=response('{"value":7}'))
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content)))
    monkeypatch.setattr("app.llm.genai.Client", lambda **_: client)

    llm = GeminiLLM(settings(ai_provider="gemini", gemini_model="gemini-test"))
    result = await llm.generate(
        task="test",
        system="system instructions",
        prompt="user prompt",
        output=Result,
        effort="low",
        max_tokens=100,
        context=Result(value=0),
    )

    assert result == Result(value=7)
    kwargs = generate_content.await_args.kwargs
    assert kwargs["model"] == "gemini-test"
    assert kwargs["contents"] == "user prompt"
    assert kwargs["config"].system_instruction == "system instructions"
    assert kwargs["config"].response_mime_type == "application/json"
    assert kwargs["config"].response_json_schema == Result.model_json_schema()


async def test_gemini_strips_complex_constraints_from_remote_schema(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    generate_content = AsyncMock(return_value=response('{"slug":"valid-slug","values":[1,2],"score":50}'))
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content)))
    monkeypatch.setattr("app.llm.genai.Client", lambda **_: client)
    llm = GeminiLLM(settings(ai_provider="gemini"))

    result = await llm.generate(
        task="test",
        system="system",
        prompt="prompt",
        output=ConstrainedResult,
        effort="low",
        max_tokens=100,
        context=ConstrainedResult(slug="valid-slug", values=[1, 2], score=50),
    )

    assert result == ConstrainedResult(slug="valid-slug", values=[1, 2], score=50)
    schema = generate_content.await_args.kwargs["config"].response_json_schema
    slug_schema = schema["properties"]["slug"]
    values_schema = schema["properties"]["values"]
    score_schema = schema["properties"]["score"]
    assert "pattern" not in slug_schema and slug_schema["maxLength"] == 60
    assert "minItems" not in values_schema and "maxItems" not in values_schema
    assert score_schema["minimum"] == 1 and score_schema["maximum"] == 100
    assert schema["properties"]["values"]["items"]["type"] == "integer"


async def test_gemini_missing_structured_output_is_retryable(monkeypatch: pytest.MonkeyPatch) -> None:
    generate_content = AsyncMock(return_value=response(None))
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content)))
    monkeypatch.setattr("app.llm.genai.Client", lambda **_: client)
    llm = GeminiLLM(settings(ai_provider="gemini"))

    with pytest.raises(LLMError, match="no structured output") as exc:
        await llm.generate(
            task="test",
            system="system",
            prompt="prompt",
            output=Result,
            effort="low",
            max_tokens=100,
            context=Result(value=0),
        )

    assert exc.value.retryable


async def test_gemini_prompt_block_is_not_retryable(monkeypatch: pytest.MonkeyPatch) -> None:
    feedback = SimpleNamespace(block_reason="SAFETY")
    generate_content = AsyncMock(return_value=response(None, prompt_feedback=feedback))
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content)))
    monkeypatch.setattr("app.llm.genai.Client", lambda **_: client)
    llm = GeminiLLM(settings(ai_provider="gemini"))

    with pytest.raises(LLMError, match="request declined") as exc:
        await llm.generate(
            task="test",
            system="system",
            prompt="prompt",
            output=Result,
            effort="low",
            max_tokens=100,
            context=Result(value=0),
        )

    assert not exc.value.retryable


@pytest.mark.parametrize(("code", "retryable"), [(429, True), (503, True), (400, False)])
async def test_gemini_classifies_api_errors(
    monkeypatch: pytest.MonkeyPatch, code: int, retryable: bool
) -> None:
    error = genai_errors.APIError(code=code, response_json={"error": {"message": "test"}})
    generate_content = AsyncMock(side_effect=error)
    client = SimpleNamespace(aio=SimpleNamespace(models=SimpleNamespace(generate_content=generate_content)))
    monkeypatch.setattr("app.llm.genai.Client", lambda **_: client)
    llm = GeminiLLM(settings(ai_provider="gemini"))

    with pytest.raises(LLMError) as exc:
        await llm.generate(
            task="test",
            system="system",
            prompt="prompt",
            output=Result,
            effort="low",
            max_tokens=100,
            context=Result(value=0),
        )

    assert exc.value.retryable is retryable
