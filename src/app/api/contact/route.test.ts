import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  checkRateLimit: vi.fn(() => ({
    allowed: true,
    remaining: 4,
    resetAt: Date.now() + 60_000,
  })),
  verifyTurnstileToken: vi.fn(async () => ({ success: true })),
  send: vi.fn(async () => ({})),
  Resend: vi.fn(class {
    emails = { send: mocks.send };
  }),
}));

vi.mock("@/lib/rate-limit", () => ({
  checkRateLimit: mocks.checkRateLimit,
}));

vi.mock("@/lib/turnstile", () => ({
  verifyTurnstileToken: mocks.verifyTurnstileToken,
}));

vi.mock("resend", () => ({
  Resend: mocks.Resend,
}));

import { POST } from "./route";

describe("contact route", () => {
  beforeEach(() => {
    mocks.checkRateLimit.mockClear();
    mocks.verifyTurnstileToken.mockClear();
    mocks.send.mockClear();
    mocks.Resend.mockClear();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function inquiry(lang = "en") {
    return new Request("http://localhost/api/contact", {
      method: "POST",
      body: JSON.stringify({
        name: "Test", email: "reader@example.com", program: "other",
        lang, message: "Hello", privacyConsent: true, turnstileToken: "test",
      }),
    });
  }

  it.each(["en", "zh"])("delivers both %s emails and optional lead", async (lang) => {
    vi.stubEnv("ADMIN_EMAIL", "admin@example.com");
    vi.stubEnv("RESEND_API_KEY", "test");
    vi.stubEnv("AIRTABLE_BASE_ID", "test-base");
    vi.stubEnv("AIRTABLE_API_KEY", "test");
    vi.stubEnv("AIRTABLE_TABLE_NAME", "Leads");
    const deliver = vi.fn(async () => new Response(null, { status: 201 }));
    vi.stubGlobal("fetch", deliver);
    expect((await POST(inquiry(lang))).status).toBe(200);
    expect(mocks.send).toHaveBeenCalledTimes(2);
    expect(mocks.send).toHaveBeenNthCalledWith(2, expect.objectContaining({
      to: "reader@example.com", subject: expect.stringContaining(lang === "zh" ? "感谢" : "Thank you"),
    }));
    expect(deliver).toHaveBeenCalledWith("https://api.airtable.com/v0/test-base/Leads",
      expect.objectContaining({ method: "POST" }));
  });

  it("reports a rejected notification without confirming delivery", async () => {
    vi.stubEnv("ADMIN_EMAIL", "admin@example.com");
    vi.stubEnv("RESEND_API_KEY", "test");
    mocks.send.mockResolvedValueOnce({ error: { message: "rejected" } });
    expect((await POST(inquiry())).status).toBe(500);
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });

  it("rejects submissions without privacy consent before side effects", async () => {
    const request = new Request("http://localhost/api/contact", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "Test User",
        email: "test@example.com",
        program: "other",
        message: "Hello",
        lang: "en",
      }),
    });

    const response = await POST(request);
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.fieldErrors.privacyConsent).toBeTruthy();
    expect(mocks.checkRateLimit).not.toHaveBeenCalled();
    expect(mocks.verifyTurnstileToken).not.toHaveBeenCalled();
    expect(mocks.Resend).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
  });
});
