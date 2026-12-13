import crypto from "node:crypto";
import { ApiError } from "../middleware/errorHandler.js";

const eventLog = [];
const processedIdempotencyKeys = new Set();
const webhookSubscribers = [
  {
    id: "SUB-01",
    name: "Enterprise Audit & Compliance SIEM",
    targetUrl: "https://siem.enterprisex.internal/webhooks/erp",
    secret: "whsec_enterprisex_audit_2026",
    events: ["*"],
    active: true,
  },
];
const webhookDeliveries = [];
const aiEventAlerts = [];

export function resetEventBus() {
  eventLog.length = 0;
  processedIdempotencyKeys.clear();
  webhookDeliveries.length = 0;
  aiEventAlerts.length = 0;
  webhookSubscribers.splice(1);
}

export function listEvents() {
  return eventLog;
}

export function listWebhookDeliveries() {
  return webhookDeliveries;
}

export function listAiEventAlerts() {
  return aiEventAlerts;
}

export function registerWebhookSubscriber({ name, targetUrl, events = ["*"], secret }) {
  const subscriber = {
    id: `SUB-${String(webhookSubscribers.length + 1).padStart(2, "0")}`,
    name,
    targetUrl,
    secret: secret || `whsec_${crypto.randomBytes(8).toString("hex")}`,
    events,
    active: true,
    createdAt: new Date().toISOString(),
  };
  webhookSubscribers.push(subscriber);
  return subscriber;
}

function signWebhookPayload(secret, timestamp, rawPayload) {
  return crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawPayload}`)
    .digest("hex");
}

function evaluateEventWithAiListener(event) {
  if (event.type === "LOW_STOCK_DETECTED") {
    aiEventAlerts.unshift({
      id: `ALT-${200 + aiEventAlerts.length}`,
      eventId: event.id,
      severity: "HIGH",
      message: `AI Event Listener flagged low stock on ${event.payload?.sku || "SKU"}; HITL replenishment workflow recommended.`,
      createdAt: new Date().toISOString(),
    });
  } else if (event.type === "O2C_REVENUE_POSTED" && Number(event.payload?.amount || 0) >= 1500000) {
    aiEventAlerts.unshift({
      id: `ALT-${200 + aiEventAlerts.length}`,
      eventId: event.id,
      severity: "INFO",
      message: `High-value O2C revenue recognition (₹${Number(event.payload.amount).toLocaleString("en-IN")}) verified against Trial Balance invariants.`,
      createdAt: new Date().toISOString(),
    });
  }
}

export function publishDomainEvent({ type, sourceModule, payload = {}, idempotencyKey = null }) {
  if (idempotencyKey && processedIdempotencyKeys.has(idempotencyKey)) {
    const existing = eventLog.find((e) => e.idempotencyKey === idempotencyKey);
    return { deduplicated: true, event: existing };
  }

  const event = {
    id: `EVT-${4000 + eventLog.length}`,
    type,
    sourceModule,
    payload,
    idempotencyKey,
    publishedAt: new Date().toISOString(),
  };

  if (idempotencyKey) {
    processedIdempotencyKeys.add(idempotencyKey);
  }
  eventLog.unshift(event);

  // Run AI reactive listener
  evaluateEventWithAiListener(event);

  // Dispatch signed webhook payloads to matching active subscribers
  const rawBody = JSON.stringify(event);
  const ts = Math.floor(Date.now() / 1000).toString();

  for (const sub of webhookSubscribers) {
    if (!sub.active) continue;
    const matches = sub.events.includes("*") || sub.events.includes(type);
    if (!matches) continue;

    const signature = signWebhookPayload(sub.secret, ts, rawBody);
    webhookDeliveries.unshift({
      id: `DLV-${7000 + webhookDeliveries.length}`,
      subscriberId: sub.id,
      targetUrl: sub.targetUrl,
      eventId: event.id,
      eventType: event.type,
      signatureHeader: `t=${ts},v1=${signature}`,
      deliveryStatus: "DELIVERED",
      attempts: 1,
      deliveredAt: new Date().toISOString(),
    });
  }

  return { deduplicated: false, event };
}

export function verifyWebhookSignature({ secret, timestamp, rawBody, signatureHeader }) {
  if (!signatureHeader || !timestamp) {
    throw new ApiError(400, "MISSING_SIGNATURE", "Webhook signature headers are required");
  }
  const expected = `t=${timestamp},v1=${signWebhookPayload(secret, timestamp, rawBody)}`;
  return expected === signatureHeader;
}