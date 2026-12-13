import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore } from "../store/erpStore.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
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

test("health and readiness probes return 200 OK", async () => {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const healthBody = await healthRes.json();
  assert.equal(healthBody.status, "healthy");

  const readyRes = await fetch(`${baseUrl}/ready`);
  assert.equal(readyRes.status, 200);
  const readyBody = await readyRes.json();
  assert.equal(readyBody.status, "ready");
});

test("finance journal entry rejects identical debit/credit accounts", async () => {
  const res = await fetch(`${baseUrl}/api/v1/finance/journal-entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reference: "Invalid Self Transfer",
      debitAccount: "1010-HDFC",
      creditAccount: "1010-HDFC",
      amount: 5000,
    }),
  });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.error.code, "SAME_ACCOUNT_ERROR");
});

test("procurement enforces vendor compliance hold before issuing PO", async () => {
  const blockedRes = await fetch(`${baseUrl}/api/v1/procurement/purchase-orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vendorId: "VND-127",
      title: "Precision Casting Batch",
      totalAmount: 250000,
    }),
  });
  assert.equal(blockedRes.status, 409);

  const validRes = await fetch(`${baseUrl}/api/v1/procurement/purchase-orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      vendorId: "VND-104",
      title: "Alloy Steel Rods",
      totalAmount: 1200000,
    }),
  });
  assert.equal(validRes.status, 201);
  const validBody = await validRes.json();
  assert.equal(validBody.data.status, "Pending Approval");
});

test("sales order deducts inventory atomically and blocks overselling", async () => {
  const okRes = await fetch(`${baseUrl}/api/v1/sales/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Pune Metro Corp",
      sku: "SKU-409",
      quantity: 10,
      totalAmount: 95000,
    }),
  });
  assert.equal(okRes.status, 201);

  const oversellRes = await fetch(`${baseUrl}/api/v1/sales/orders`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customerName: "Pune Metro Corp",
      sku: "SKU-409",
      quantity: 500,
      totalAmount: 4500000,
    }),
  });
  assert.equal(oversellRes.status, 409);
  const errBody = await oversellRes.json();
  assert.equal(errBody.error.code, "INSUFFICIENT_STOCK");
});

test("AI copilot orchestrator grounds answers and supports fallback mode", async () => {
  const aiRes = await fetch(`${baseUrl}/api/v1/ai/copilot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: "Check low stock items",
      module: "inventory",
      role: "warehouse",
    }),
  });
  assert.equal(aiRes.status, 200);
  const aiBody = await aiRes.json();
  assert.equal(aiBody.data.grounded, true);
  assert.ok(aiBody.data.citations.includes("SKU-409"));

  const fallbackRes = await fetch(`${baseUrl}/api/v1/ai/copilot`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      prompt: "Check low stock items",
      module: "inventory",
      simulateFailure: true,
    }),
  });
  assert.equal(fallbackRes.status, 200);
  const fallbackBody = await fallbackRes.json();
  assert.equal(fallbackBody.data.status, "fallback");
});