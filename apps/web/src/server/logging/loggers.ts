import "server-only";
import { createLogger } from "./logger";

/** Module loggers. Each line carries `module`, so logs can be filtered per subsystem. */
export const authLogger = createLogger("auth");
export const dalLogger = createLogger("dal");
export const queueLogger = createLogger("queue");
export const mailLogger = createLogger("mail");
export const aiLogger = createLogger("ai");
