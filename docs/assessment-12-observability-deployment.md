# Assessment 12 – Observability, Telemetry, CI/CD & Production Deployment

## 1. Objective
Add production request tracing, live operational telemetry, automated GitHub Actions CI/CD verification, container definitions, and Render + Vercel deployment manifests.

## 2. Operational & Deployment Architecture
- **Correlation & Telemetry:** `telemetryMiddleware` injects `X-Request-Id` headers across every request and aggregates latency, HTTP status buckets, route counters, and AI invocation counts at `GET /metrics`.
- **CI/CD Pipeline:** `.github/workflows/ci.yml` runs all backend integration/AI evaluation tests alongside frontend unit tests and Next.js production builds on every push.
- **Cloud Deployment:**
  - **Backend (Render):** Defined via `render.yaml` (`rootDir: backend`, `healthCheckPath: /health`).
  - **Frontend (Vercel):** Configured via `frontend/vercel.json` with `NEXT_PUBLIC_API_BASE_URL` pointing to the deployed Render backend URL.

## 3. Local & Production Verification
```bash
cd backend && npm test
cd frontend && npm test && npm run build