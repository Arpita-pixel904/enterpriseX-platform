import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore } from "../store/erpStore.js";
import { resetEventBus, verifyWebhookSignature } from "../services/erpEventBus.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  resetEventBus();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  const app = createApp();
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

test("event bus enforces idempotency keys and dispatches HMAC-signed webhooks", async () => {
  const firstRes = await fetch(`${baseUrl}/api/v1/events/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "LOW_STOCK_DETECTED",
      sourceModule: "inventory",
      idempotencyKey: "stock-alert-sku409-20261213",
      payload: { sku: "SKU-409", remaining: 38 },
    }),
  });
  assert.equal(firstRes.status, 201);
  const firstBody = (await firstRes.json()).data;
  assert.equal(firstBody.deduplicated, false);

  // Duplicate event with same idempotencyKey returns deduplicated: true
  const dupRes = await fetch(`${baseUrl}/api/v1/events/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "LOW_STOCK_DETECTED",
      sourceModule: "inventory",
      idempotencyKey: "stock-alert-sku409-20261213",
      payload: { sku: "SKU-409", remaining: 38 },
    }),
  });
  assert.equal(dupRes.status, 200);
  assert.equal((await dupRes.json()).data.deduplicated, true);

  // Verify webhook delivery signature and reactive AI alert
  const dlvRes = await fetch(`${baseUrl}/api/v1/events/deliveries`);
  const deliveries = (await dlvRes.json()).data;
  assert.equal(deliveries.length, 1);

  const sigHeader = deliveries[0].signatureHeader;
  const ts = sigHeader.split(",")[0].slice(2);
  const validSig = verifyWebhookSignature({
    secret: "whsec_enterprisex_audit_2026",
    timestamp: ts,
    rawBody: JSON.stringify(firstBody.event),
    signatureHeader: sigHeader,
  });
  assert.equal(validSig, true);

  const alertsRes = await fetch(`${baseUrl}/api/v1/events/ai-alerts`);
  const alerts = (await alertsRes.json()).data;
  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].severity, "HIGH");
});