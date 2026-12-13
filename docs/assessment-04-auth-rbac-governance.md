# Assessment 04 – Authentication, RBAC & Enterprise Governance

## 1. Objective
Implement cryptographic Bearer token authentication, role-based access control (RBAC) across ERP endpoints, governance audit trails, and role-isolated AI Copilot guardrails.

## 2. Security & Governance Controls
- **HMAC-SHA256 Signed Tokens:** `/api/v1/auth/login` issues signed JWT-format tokens; tampered tokens fail with `401 INVALID_TOKEN`.
- **Module RBAC Matrix:** Enforces least-privilege access across `admin`, `manager`, `finance`, `procurement`, `warehouse`, and `sales` roles, logging unauthorized attempts to the governance audit log (`/api/v1/auth/audit-logs`).
- **AI Governance & Prompt Injection Guardrails:**
  - Copilot derives the user's effective role directly from the verified auth context rather than trusting client-supplied role strings.
  - Blocks cross-module privilege escalation (`status: "forbidden"`) and detects prompt-injection patterns (`status: "blocked"`).

## 3. Verification
```bash
cd backend
npm test