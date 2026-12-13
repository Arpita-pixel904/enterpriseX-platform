import { ApiError } from "./errorHandler.js";

const rateLimitBuckets = new Map();

export function resetRateLimiter() {
  rateLimitBuckets.clear();
}

export function securityHeadersMiddleware(req, res, next) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'");
  next();
}

export function createRateLimiter({ windowMs = 60_000, maxRequests = 120 } = {}) {
  return (req, res, next) => {
    const clientKey = req.headers["x-client-id"] || req.ip || "local-client";
    const now = Date.now();
    const entry = rateLimitBuckets.get(clientKey);

    if (!entry || now - entry.windowStart >= windowMs) {
      rateLimitBuckets.set(clientKey, { windowStart: now, count: 1 });
      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", String(maxRequests - 1));
      return next();
    }

    if (entry.count >= maxRequests) {
      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", "0");
      return next(
        new ApiError(
          429,
          "RATE_LIMIT_EXCEEDED",
          `Rate limit of ${maxRequests} requests per ${Math.round(windowMs / 1000)}s exceeded`
        )
      );
    }

    entry.count += 1;
    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(maxRequests - entry.count));
    return next();
  };
}

export function sanitizeSensitiveText(text) {
  if (typeof text !== "string") return text;
  return text
    // Mask Bearer tokens or webhook secrets
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED_TOKEN]")
    .replace(/whsec_[A-Za-z0-9_]+/g, "whsec_[REDACTED]")
    // Mask 15-char Indian GSTIN patterns
    .replace(/\b\d{2}[A-Z]{5}\d{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}\b/g, "[REDACTED_GSTIN]")
    // Mask 10-char PAN patterns
    .replace(/\b[A-Z]{5}\d{4}[A-Z]{1}\b/g, "[REDACTED_PAN]");
}

export function getSecurityPostureSummary() {
  return {
    headersEnforced: [
      "X-Content-Type-Options",
      "X-Frame-Options",
      "Referrer-Policy",
      "Permissions-Policy",
      "Content-Security-Policy",
    ],
    dlpPatternsActive: ["BEARER_TOKEN", "WEBHOOK_SECRET", "GSTIN", "PAN"],
    rateLimitingActive: true,
    activeTrackedClients: rateLimitBuckets.size,
  };
}