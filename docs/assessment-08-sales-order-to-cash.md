# Assessment 08 – Sales, Order Fulfillment & Automated Revenue Recognition

## 1. Objective
Implement a complete Order-to-Cash (O2C) workflow connecting sales order stock reservation, dispatch fulfillment, customer invoicing, automated double-entry Revenue/COGS posting, and AI pipeline insights.

## 2. Core Controls
- **Atomic Stock Reservation & Outbound Ledger:** `POST /api/v1/sales/orders` validates stock availability, decrements inventory, and records a `SALES_OUT` movement.
- **Automated O2C Revenue Recognition:** `POST /api/v1/sales/orders/:id/dispatch` transitions confirmed orders to `Invoiced`, issues a customer invoice (`GET /api/v1/sales/invoices`), and posts a balanced multi-line Revenue + COGS journal entry directly to Finance so the Trial Balance remains balanced.
- **AI Pipeline Insights:** `GET /api/v1/sales/ai-pipeline-insights` reports recognized revenue versus open order pipeline value.

## 3. Verification
```bash
cd backend
npm test