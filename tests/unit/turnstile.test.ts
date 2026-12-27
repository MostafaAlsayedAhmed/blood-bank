import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyTurnstile } from "@/server/services/turnstile";

function mockSiteverify(body: unknown, status = 200) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function configure() {
  vi.stubEnv("TURNSTILE_SITE_KEY", "site-key");
  vi.stubEnv("TURNSTILE_SECRET_KEY", "secret-key");
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("verifyTurnstile", () => {
  it("skips the check in development when not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    expect(await verifyTurnstile(undefined)).toBe("passed");
  });

  it("fails closed in production when not configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TURNSTILE_SITE_KEY", "");
    vi.stubEnv("TURNSTILE_SECRET_KEY", "");
    await expect(verifyTurnstile("token")).rejects.toMatchObject({ code: "INTERNAL" });
  });

  it("fails a missing or oversized token without calling Cloudflare", async () => {
    configure();
    const fetchMock = mockSiteverify({ success: true });
    expect(await verifyTurnstile(undefined)).toBe("failed");
    expect(await verifyTurnstile("x".repeat(2049))).toBe("failed");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("passes only when Cloudflare says success, and never sends the client IP", async () => {
    configure();
    const fetchMock = mockSiteverify({ success: true });
    expect(await verifyTurnstile("token")).toBe("passed");
    const body = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1].body as URLSearchParams;
    expect(body.get("response")).toBe("token");
    expect(body.has("remoteip")).toBe(false);

    mockSiteverify({ success: false, "error-codes": ["invalid-input-response"] });
    expect(await verifyTurnstile("token")).toBe("failed");
  });

  it("treats a Cloudflare error as unavailable (INTERNAL)", async () => {
    configure();
    mockSiteverify({}, 500);
    await expect(verifyTurnstile("token")).rejects.toMatchObject({ code: "INTERNAL" });
  });
});
