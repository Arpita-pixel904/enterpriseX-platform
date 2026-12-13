import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetStore, store } from "../store/erpStore.js";
import { resetEventBus } from "../services/erpEventBus.js";
import { resetWorkflowRuns } from "../services/agentWorkflowEngine.js";
import { resetRateLimiter } from "../middleware/securityHardening.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetStore();
  store.goodsReceipts = [];
  store.customerInvoices = [];
  store.stockMovements = [];
  resetEventBus();
  resetWorkflowRuns();
  resetRateLimiter();

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  const app = createApp({ rateLimitMax: 500 });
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

test("full-lifecycle capstone: HITL replenishment -> PO approval -> GRN -> O2C dispatch -> Executive KPIs", async () => {
  // 1. Trigger AI HITL replenishment workflow for low-stock SKU-409
  const wfRes = await fetch(`${baseUrl}/api/v1/ai/workflows/replenishment`, { method: "POST" });
  assert.equal(wfRes.status, 201);
  const wf = (await wfRes.json()).data;

  // 2. Human approves workflow -> creates PO
  const approveWf = await fetch(`${baseUrl}/api/v1/ai/workflows/${wf.id}/decision`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ decision: "APPROVE" }),
  });
  const createdPo = (await approveWf.json()).data.createdPo;
  assert.ok(createdPo.id);

  // 3. Approve PO if high-value and receive goods via GRN
  if (createdPo.status === "Pending Approval") {
    await fetch(`${baseUrl}/api/v1/procurement/purchase-orders/${createdPo.id}/approve`, {
      method: "POST",
    });
  }
  const grnRes = await fetch(`${baseUrl}/api/v1/procurement/grn`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      poId: createdPo.id,
      sku: "SKU-409",
      receivedQty: 150,
    }),
  });
  assert.equal(grnRes.status, 201);

  // 4. Dispatch open Sales Order SO-7713 -> issues invoice, posts Revenue/COGS journal, emits event
  const dispatchRes = await fetch(`${baseUrl}/api/v1/sales/orders/SO-7713/dispatch`, {
    method: "POST",
  });
  assert.equal(dispatchRes.status, 200);

  // 5. Verify consolidated Executive Control Tower overview
  const execRes = await fetch(`${baseUrl}/api/v1/executive/overview`);
  assert.equal(execRes.status, 200);
  const overview = (await execRes.json()).data;

  assert.equal(overview.kpis.trialBalanceVerified, true);
  assert.equal(overview.kpis.lowStockSkuCount, 0);
  assert.equal(overview.kpis.recognizedRevenueInr, 6375000);
  assert.equal(overview.governanceAndAi.aiQualityGatePassed, true);
  assert.ok(overview.governanceAndAi.domainEventsPublished >= 1);
});