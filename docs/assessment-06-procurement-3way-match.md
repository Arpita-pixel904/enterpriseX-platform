# Assessment 06 – Procurement, Vendor Onboarding & 3-Way GRN Matching

## 1. Objective
Implement an integrated Procure-to-Pay (P2P) workflow linking vendor compliance, purchase order approvals, Goods Receipt Note (GRN) stock increments, 3-way invoice matching, and AI vendor risk analysis.

## 2. Core Controls
- **PO Approval Lifecycle:** High-value purchase orders (`>= ₹10,00,000`) enter `Pending Approval` and require explicit sign-off (`POST /api/v1/procurement/purchase-orders/:id/approve`) before goods receipt.
- **GRN & Atomic Stock Increment:** `POST /api/v1/procurement/grn` verifies PO readiness, generates a GRN record, and increments warehouse SKU stock levels atomically.
- **3-Way Invoice Matching:** `POST /api/v1/procurement/three-way-match` validates that a verified GRN exists (`422 MISSING_GRN` otherwise) and compares vendor invoice amounts against PO totals within configurable tolerance bands (`APPROVED_FOR_PAYMENT` vs `HOLD_PRICE_VARIANCE`).
- **AI Risk Advisor:** `GET /api/v1/procurement/ai-risk-review` highlights vendors under audit or below SLA targets alongside pending approvals.

## 3. Verification
```bash
cd backend
npm test