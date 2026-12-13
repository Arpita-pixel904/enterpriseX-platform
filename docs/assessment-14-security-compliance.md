# Assessment 14 – Security Hardening, PII Redaction, Rate Limiting & Compliance Controls

## 1. Objective
Harden the EnterpriseX API surface with defensive HTTP headers, per-client sliding-window rate limiting, and Data Loss Prevention (DLP) redaction across AI prompts and outputs.

## 2. Security & Compliance Controls
- **Defensive HTTP Headers:** `securityHeadersMiddleware` enforces `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and strict `Content-Security-Policy`.
- **Sliding-Window Rate Limiter:** Protects endpoints from abuse with `X-RateLimit-Limit` / `X-RateLimit-Remaining` headers and `429 RATE_LIMIT_EXCEEDED` responses.
- **AI DLP & PII Masking:** `sanitizeSensitiveText` strips raw GSTIN, PAN, Bearer tokens, and webhook secrets before prompt processing and response emission.

## 3. Verification
```bash
cd backend
npm test