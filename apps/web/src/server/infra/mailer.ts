import "server-only";
import nodemailer, { type Transporter } from "nodemailer";
import { env } from "@/config/env";
import { mailLogger } from "@/server/logging";

let transport: Transporter | undefined;

export async function sendMail(to: string, subject: string, text: string, html?: string) {
  transport ??= nodemailer.createTransport({
    host: env().SMTP_HOST,
    port: env().SMTP_PORT,
    secure: false,
    // Fail fast instead of hanging for minutes when the SMTP server is slow or unreachable.
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  try {
    const info = await transport.sendMail({ from: env().SMTP_FROM, to, subject, text, html });
    mailLogger.info({ messageId: info.messageId, subject }, "email sent");
  } catch (err) {
    // The recipient address is personal data: log the subject, not the address.
    mailLogger.error({ err, subject }, "email delivery failed");
    throw err;
  }
}
