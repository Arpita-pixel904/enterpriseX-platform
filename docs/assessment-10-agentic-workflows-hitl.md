# Assessment 10 – Multi-Step Agentic Workflows & Human-in-the-Loop (HITL) Approvals

## 1. Objective
Implement multi-step ERP agent workflows with explicit execution traces, Human-in-the-Loop (HITL) approval gates before financial/procurement mutations, and full governance audit logging.

## 2. Workflow & Safety Architecture
- **Multi-Step Execution Trace:** `POST /api/v1/ai/workflows/replenishment` inspects low-stock SKUs, verifies an active SLA-compliant vendor, and prepares a draft PO proposal while pausing at `PENDING_HUMAN_APPROVAL`.
- **HITL Approval Gate:** `POST /api/v1/ai/workflows/:id/decision` enforces explicit `APPROVE` or `REJECT` actions. Approving creates the live Purchase Order in Procurement; rejecting cancels execution without mutating PO state.

## 3. Verification
```bash
cd backend
npm test