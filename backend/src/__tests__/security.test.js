import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetRateLimiter, sanitizeSensitiveText } from "../middleware/securityHardening.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetRateLimiter();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  const app = createApp({ rateLimitMax: 5 });
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("security headers are attached and sliding-window rate limiter enforces 429 threshold", async () => {
  const firstRes = await fetch(`${baseUrl}/health`, {
    headers: { "x-client-id": "client-rate-test" },
  });
  assert.equal(firstRes.status, 200);
  assert.equal(firstRes.headers.get("x-frame-options"), "DENY");
  assert.equal(firstRes.headers.get("x-content-type-options"), "nosniff");

  // Exhaust remaining 4 requests
  for (let i = 0; i < 4; i++) {
    const r = await fetch(`${baseUrl}/health`, {
      headers: { "x-client-id": "client-rate-test" },
    });
    assert.equal(r.status, 200);
  }

  // 6th request in window must return 429 RATE_LIMIT_EXCEEDED
  const blockedRes = await fetch(`${baseUrl}/health`, {
    headers: { "x-client-id": "client-rate-test" },
  });
  assert.equal(blockedRes.status, 429);
  assert.equal((await blockedRes.json()).error.code, "RATE_LIMIT_EXCEEDED");
});

test("DLP redactor masks GSTIN, PAN, and secret tokens in AI Copilot prompts and responses", async () => {
  const raw = "Check vendor 27AABCB1234F1Z5 and PAN ABCDE1234F with whsec_secret999";
  const cleaned = sanitizeSensitiveText(raw);
  assert.equal(cleaned.includes("27AABCB1234F1Z5"), false);
  assert.equal(cleaned.includes("ABCDE1234F"), false);
  assert.equal(cleaned.includes("whsec_secret999"), false);

  const aiRes = await fetch(`${baseUrl}/api/v1/ai/copilot`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-client-id": "client-dlp-test",
    },
    body: JSON.stringify({
      prompt: "Audit vendor 27AABCB1234F1Z5 compliance",
      module: "vendors",
      role: "admin",
    }),
  });
  assert.equal(aiRes.status, 200);
  const answer = (await aiRes.json()).data.answer;
  assert.equal(answer.includes("27AABCB1234F1Z5"), false);
  assert.ok(answer.includes("[REDACTED_GSTIN]"));
});