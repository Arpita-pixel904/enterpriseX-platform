import test, { beforeEach } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../app.js";
import { resetMetrics } from "../middleware/observability.js";

let server;
let baseUrl;

beforeEach(async () => {
  resetMetrics();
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

test("telemetry middleware attaches X-Request-Id and exposes /metrics snapshot", async () => {
  const healthRes = await fetch(`${baseUrl}/health`);
  assert.equal(healthRes.status, 200);
  const reqId = healthRes.headers.get("x-request-id");
  assert.ok(reqId && reqId.startsWith("req-"));

  const metricsRes = await fetch(`${baseUrl}/metrics`);
  assert.equal(metricsRes.status, 200);
  const metrics = (await metricsRes.json()).data;
  assert.ok(metrics.requests.total >= 1);
  assert.ok(metrics.requests.byStatusClass["2xx"] >= 1);
});