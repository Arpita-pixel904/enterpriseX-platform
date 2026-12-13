# Assessment 13 – Cross-Module Event Bus, Asynchronous Processing & Webhooks

## 1. Objective
Implement an idempotent domain event bus (`erpEventBus`) with HMAC-SHA256 signed webhook deliveries and reactive AI event listeners across Finance, Procurement, Inventory, and Sales.

## 2. Core Controls
- **Idempotency Deduplication:** `POST /api/v1/events/publish` tracks `idempotencyKey` tokens to guarantee at-most-once event processing across retries.
- **HMAC-SHA256 Signed Webhooks:** Active subscribers receive timestamped `t=<unix>,v1=<hmac>` signatures verifiable via `verifyWebhookSignature`.
- **Reactive AI Event Listener:** Automatically inspects domain events such as `LOW_STOCK_DETECTED` and `O2C_REVENUE_POSTED` to surface real-time operational alerts at `GET /api/v1/events/ai-alerts`.

## 3. Verification
```bash
cd backend
npm test