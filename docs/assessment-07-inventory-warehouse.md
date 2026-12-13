# Assessment 07 – Inventory, Warehouse Operations & Automated Reorder Engine

## 1. Objective
Implement multi-warehouse inventory tracking, immutable stock movement logs, inter-warehouse stock transfers, live valuation reporting, and AI-driven replenishment planning.

## 2. Core Controls
- **Immutable Stock Movement Ledger:** Every stock adjustment or transfer generates a traceable movement entry (`GET /api/v1/inventory/movements`).
- **Inter-Warehouse Transfers:** `POST /api/v1/inventory/transfers` validates distinct source/destination warehouses and sufficient source inventory before shifting stock atomically.
- **Valuation & AI Replenishment:** `GET /api/v1/inventory/valuation` calculates total units and INR valuation across hubs, while `GET /api/v1/inventory/ai-replenishment` computes safety-buffer reorder quantities for SKUs below their reorder point.

## 3. Verification
```bash
cd backend
npm test