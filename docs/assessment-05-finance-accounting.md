# Assessment 05 – Finance & Accounting Core Engine

## 1. Objective
Deliver a double-entry general ledger engine supporting multi-line balanced journal entries, Chart of Accounts validation, Segregation of Duties (SoD) posting controls, live Trial Balance reporting, and AI-assisted ledger anomaly detection.

## 2. Core Controls
- **Double-Entry Invariant:** Every journal entry validates that total debits equal total credits (`validateBalancedLines`) and each line is strictly single-sided.
- **Segregation of Duties (SoD):** `POST /api/v1/finance/journal-entries/:id/post` blocks the user who drafted a journal entry from self-posting it (`403 SOD_VIOLATION`), requiring secondary review by another authorized officer/manager.
- **Trial Balance & AI Reconciliation:** `GET /api/v1/finance/trial-balance` aggregates posted lines across all Chart of Accounts codes, while `GET /api/v1/finance/ai-reconcile` surfaces pending approvals and high-value items.

## 3. Verification
```bash
cd backend
npm test