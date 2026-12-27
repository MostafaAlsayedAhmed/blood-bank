import "server-only";
import { DomainError } from "@/domain/errors";
import { logger } from "@/lib/logger";

const SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
// Cloudflare documents tokens of up to 2048 characters.
const MAX_TOKEN_LENGTH = 2048;
const TIMEOUT_MS = 8000;

export type TurnstileOutcome = "passed" | "failed";

/** Public site key rendered into /register; null when Turnstile is not configured. */
export function turnstileSiteKey(): string | null {
  return process.env.TURNSTILE_SITE_KEY || null;
}

/**
 * Server-side check of the Cloudflare Turnstile token on /register.
 * The client IP is deliberately not sent (data minimisation; Cloudflare is a foreign processor, L1).
 * Not configured: development skips the check, production fails closed.
 * A Cloudflare outage also fails closed (INTERNAL → "registration unavailable").
 */
export async function verifyTurnstile(token: string | undefined): Promise<TurnstileOutcome> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !turnstileSiteKey()) {
    if (process.env.NODE_ENV === "production") {
      throw new DomainError("INTERNAL", "TURNSTILE_SITE_KEY and TURNSTILE_SECRET_KEY must be set");
    }
    return "passed";
  }
  if (!token || token.length > MAX_TOKEN_LENGTH) return "failed";

  const response = await fetch(SITEVERIFY_URL, {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!response.ok) throw new DomainError("INTERNAL", `Turnstile siteverify returned HTTP ${response.status}`);

  const result = (await response.json()) as { success?: boolean; "error-codes"?: string[] };
  if (result.success === true) return "passed";
  logger.warn("turnstile check failed", { errorCodes: result["error-codes"] ?? [] });
  return "failed";
}
