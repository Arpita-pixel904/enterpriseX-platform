import { Router } from "express";
import { z } from "zod";
import {
  listEvents,
  listWebhookDeliveries,
  listAiEventAlerts,
  registerWebhookSubscriber,
  publishDomainEvent,
} from "../services/erpEventBus.js";
import { requireAuth, requireModuleAccess } from "../middleware/authRbac.js";

const router = Router();

const publishEventSchema = z.object({
  type: z.string().trim().min(3, "Event type is required"),
  sourceModule: z.enum(["finance", "procurement", "inventory", "sales", "vendors", "ai"]),
  payload: z.record(z.any()).optional().default({}),
  idempotencyKey: z.string().trim().optional(),
});

const registerSubscriberSchema = z.object({
  name: z.string().trim().min(3, "Subscriber name is required"),
  targetUrl: z.string().url("Valid webhook HTTPS/HTTP URL is required"),
  events: z.array(z.string().trim().min(1)).min(1).default(["*"]),
  secret: z.string().trim().min(8).optional(),
});

router.get("/", (req, res) => {
  const events = listEvents();
  res.json({ success: true, count: events.length, data: events });
});

router.post("/publish", (req, res, next) => {
  try {
    const parsed = publishEventSchema.parse(req.body);
    const result = publishDomainEvent(parsed);
    res.status(result.deduplicated ? 200 : 201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
});

router.get("/deliveries", (req, res) => {
  const deliveries = listWebhookDeliveries();
  res.json({ success: true, count: deliveries.length, data: deliveries });
});

router.get("/ai-alerts", (req, res) => {
  const alerts = listAiEventAlerts();
  res.json({ success: true, count: alerts.length, data: alerts });
});

router.post("/subscribers", requireAuth, requireModuleAccess("audit"), (req, res, next) => {
  try {
    const parsed = registerSubscriberSchema.parse(req.body);
    const sub = registerWebhookSubscriber(parsed);
    res.status(201).json({ success: true, data: sub });
  } catch (err) {
    next(err);
  }
});

export default router;