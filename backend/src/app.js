import express from "express";
import cors from "cors";
import financeRouter from "./routes/finance.js";
import procurementRouter from "./routes/procurement.js";
import inventoryRouter from "./routes/inventory.js";
import salesRouter from "./routes/sales.js";
import vendorsRouter from "./routes/vendors.js";
import aiRouter from "./routes/ai.js";
import { notFoundHandler, errorHandler } from "./middleware/errorHandler.js";

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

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
      modules: ["finance", "procurement", "inventory", "sales", "vendors", "ai"],
    });
  });

  app.use("/api/v1/finance", financeRouter);
  app.use("/api/v1/procurement", procurementRouter);
  app.use("/api/v1/inventory", inventoryRouter);
  app.use("/api/v1/sales", salesRouter);
  app.use("/api/v1/vendors", vendorsRouter);
  app.use("/api/v1/ai", aiRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}