import express from "express";
import cors from "cors";
import authRouter from "./routes/auth.js";
import financeRouter from "./routes/finance.js";
import procurementRouter from "./routes/procurement.js";
import inventoryRouter from "./routes/inventory.js";
import salesRouter from "./routes/sales.js";
import vendorsRouter from "./routes/vendors.js";
import aiRouter from "./routes/ai.js";
import eventsRouter from "./routes/events.js";
import executiveRouter from "./routes/executive.js";
import { attachAuthContext, requireModuleAccess } from "./middleware/authRbac.js";
import { telemetryMiddleware, getMetricsSnapshot } from "./middleware/observability.js";
import { securityHeadersMiddleware, createRateLimiter } from "./middleware/securityHardening.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

export function createApp({ rateLimitMax = 200 } = {}) {
  const app = express();

  app.use(securityHeadersMiddleware);
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));
  app.use(telemetryMiddleware);
  app.use(createRateLimiter({ windowMs: 60_000, maxRequests: rateLimitMax }));
  app.use(attachAuthContext);

  app.get("/health", (req, res) => {
    res.json({
      status: "healthy",
      service: "enterprisex-backend",
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/ready", (req, res) => {
    res.json({
      status: "ready",
      modules: [
        "auth",
        "executive",
        "finance",
        "procurement",
        "inventory",
        "sales",
        "vendors",
        "ai",
        "events",
      ],
    });
  });

  app.get("/metrics", (req, res) => {
    res.json({
      success: true,
      data: getMetricsSnapshot(),
    });
  });

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/executive", requireModuleAccess("executive"), executiveRouter);
  app.use("/api/v1/finance", requireModuleAccess("finance"), financeRouter);
  app.use("/api/v1/procurement", requireModuleAccess("procurement"), procurementRouter);
  app.use("/api/v1/inventory", requireModuleAccess("inventory"), inventoryRouter);
  app.use("/api/v1/sales", requireModuleAccess("sales"), salesRouter);
  app.use("/api/v1/vendors", requireModuleAccess("vendors"), vendorsRouter);
  app.use("/api/v1/ai", aiRouter);
  app.use("/api/v1/events", eventsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}