import { randomBytes } from "node:crypto";

/**
 * Report tokens are opaque, unguessable, and carry no database id.
 * 32 random bytes -> 43 base64url characters.
 */
export const REPORT_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function createReportToken(): string {
  return randomBytes(32).toString("base64url");
}

export function isValidReportToken(token: string): boolean {
  return REPORT_TOKEN_PATTERN.test(token);
}
