import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore, store } from "../store/erpStore.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  store.customerInvoices = [];
  store.stockMovements = [];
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

test("O2C dispatch generates customer invoice and auto-posts balanced Revenue + COGS journal", async () => {
  // SO-7713 is Confirmed (15 units of SKU-409 @ unitCost 4200 = 63,000 COGS, totalAmount = 1,975,000)
  const dispatchRes = await fetch(`${baseUrl}/api/v1/sales/orders/SO-7713/dispatch`, {
    method: "POST",
  });
  assert.equal(dispatchRes.status, 200);
  const body = (await dispatchRes.json()).data;

  assert.equal(body.order.status, "Invoiced");
  assert.equal(body.invoice.salesOrderId, "SO-7713");
  assert.equal(body.revenueJournal.status, "Posted");

  // Trial Balance must remain strictly balanced after automated O2C posting
  const tbRes = await fetch(`${baseUrl}/api/v1/finance/trial-balance`);
  const tb = (await tbRes.json()).data;
  assert.equal(tb.isBalanced, true);
});

test("duplicate dispatch on already dispatched order returns 409 ORDER_ALREADY_DISPATCHED", async () => {
  const res = await fetch(`${baseUrl}/api/v1/sales/orders/SO-7712/dispatch`, {
    method: "POST",
  });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).error.code, "ORDER_ALREADY_DISPATCHED");
});

test("AI sales pipeline insights summarizes recognized revenue and open orders", async () => {
  const res = await fetch(`${baseUrl}/api/v1/sales/ai-pipeline-insights`);
  assert.equal(res.status, 200);
  const insights = (await res.json()).data;
  assert.equal(insights.openOrderCount, 1);
  assert.equal(insights.recognizedRevenue, 4400000);
});