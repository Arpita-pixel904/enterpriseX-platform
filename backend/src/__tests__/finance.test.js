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

test("multi-line balanced journal entry posts via SoD approver and updates Trial Balance", async () => {
  const finLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "finance@enterprisex.io" }),
  });
  const finToken = (await finLogin.json()).data.token;

  // Create multi-line balanced journal entry (Debits = Credits = 500,000)
  const createRes = await fetch(`${baseUrl}/api/v1/finance/journal-entries`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${finToken}`,
    },
    body: JSON.stringify({
      reference: "Customer Cash Receipt & Tax Allocation",
      lines: [
        { accountCode: "1010-HDFC", debit: 500000, credit: 0 },
        { accountCode: "4010-SALES", debit: 0, credit: 423729 },
        { accountCode: "2410-TAX", debit: 0, credit: 76271 },
      ],
    }),
  });
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()).data;

  // Creator cannot self-post (SoD check -> 403 SOD_VIOLATION)
  const selfPostRes = await fetch(`${baseUrl}/api/v1/finance/journal-entries/${created.id}/post`, {
    method: "POST",
    headers: { Authorization: `Bearer ${finToken}` },
  });
  assert.equal(selfPostRes.status, 403);
  assert.equal((await selfPostRes.json()).error.code, "SOD_VIOLATION");

  // Manager approves/posts the journal entry
  const mgrLogin = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "manager@enterprisex.io" }),
  });
  const mgrToken = (await mgrLogin.json()).data.token;

  const postRes = await fetch(`${baseUrl}/api/v1/finance/journal-entries/${created.id}/post`, {
    method: "POST",
    headers: { Authorization: `Bearer ${mgrToken}` },
  });
  assert.equal(postRes.status, 200);

  // Verify Trial Balance remains balanced (grandDebit === grandCredit)
  const tbRes = await fetch(`${baseUrl}/api/v1/finance/trial-balance`, {
    headers: { Authorization: `Bearer ${mgrToken}` },
  });
  const tb = (await tbRes.json()).data;
  assert.equal(tb.isBalanced, true);
  assert.equal(tb.grandDebit, 1745000);
  assert.equal(tb.grandCredit, 1745000);
});

test("rejects unbalanced multi-line journal entries with 422 UNBALANCED_JOURNAL_ENTRY", async () => {
  const res = await fetch(`${baseUrl}/api/v1/finance/journal-entries`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      reference: "Broken Entry",
      lines: [
        { accountCode: "1010-HDFC", debit: 10000, credit: 0 },
        { accountCode: "4010-SALES", debit: 0, credit: 9000 },
      ],
    }),
  });
  assert.equal(res.status, 422);
  const body = await res.json();
  assert.equal(body.error.code, "UNBALANCED_JOURNAL_ENTRY");
});