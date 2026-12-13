import crypto from "node:crypto";

const metricsState = {
  startedAt: new Date().toISOString(),
  totalRequests: 0,
  statusCounts: {
    "2xx": 0,
    "4xx": 0,
    "5xx": 0,
  },
  routeHits: {},
  totalLatencyMs: 0,
  aiRequests: 0,
  aiFallbacks: 0,
};

export function resetMetrics() {
  metricsState.startedAt = new Date().toISOString();
  metricsState.totalRequests = 0;
  metricsState.statusCounts = { "2xx": 0, "4xx": 0, "5xx": 0 };
  metricsState.routeHits = {};
  metricsState.totalLatencyMs = 0;
  metricsState.aiRequests = 0;
  metricsState.aiFallbacks = 0;
}

export function telemetryMiddleware(req, res, next) {
  const start = Date.now();
  const requestId = req.headers["x-request-id"] || `req-${crypto.randomUUID().slice(0, 8)}`;
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  res.on("finish", () => {
    const duration = Date.now() - start;
    metricsState.totalRequests += 1;
    metricsState.totalLatencyMs += duration;

    const bucket =
      res.statusCode >= 500 ? "5xx" : res.statusCode >= 400 ? "4xx" : "2xx";
    metricsState.statusCounts[bucket] += 1;

    const routeKey = `${req.method} ${req.path}`;
    metricsState.routeHits[routeKey] = (metricsState.routeHits[routeKey] || 0) + 1;

    if (req.path.startsWith("/api/v1/ai")) {
      metricsState.aiRequests += 1;
    }
  });

  next();
}

export function getMetricsSnapshot() {
  const avgLatencyMs =
    metricsState.totalRequests > 0
      ? Number((metricsState.totalLatencyMs / metricsState.totalRequests).toFixed(2))
      : 0;

  return {
    service: "enterprisex-backend",
    uptimeSeconds: Math.floor(process.uptime()),
    startedAt: metricsState.startedAt,
    requests: {
      total: metricsState.totalRequests,
      avgLatencyMs,
      byStatusClass: metricsState.statusCounts,
      topRoutes: metricsState.routeHits,
    },
    aiTelemetry: {
      totalAiEndpointCalls: metricsState.aiRequests,
    },
  };
}