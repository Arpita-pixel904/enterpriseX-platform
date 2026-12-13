import { z } from "zod";

export const createVendorSchema = z.object({
  name: z.string().trim().min(3, "Vendor name must be at least 3 characters"),
  gstin: z
    .string()
    .trim()
    .regex(/^[0-9A-Z]{15}$/, "GSTIN must be a valid 15-character alphanumeric code"),
  paymentTerms: z.enum(["Net 15", "Net 30", "Net 45", "Immediate"]).default("Net 30"),
});

export const journalLineSchema = z.object({
  accountCode: z.string().trim().min(3),
  debit: z.number().min(0).default(0),
  credit: z.number().min(0).default(0),
});

export const createJournalEntrySchema = z.object({
  reference: z.string().trim().min(4, "Reference description is required"),
  debitAccount: z.string().trim().min(3).optional(),
  creditAccount: z.string().trim().min(3).optional(),
  amount: z.number().positive().optional(),
  lines: z.array(journalLineSchema).min(2).optional(),
});

export const createPurchaseOrderSchema = z.object({
  vendorId: z.string().trim().min(3, "Vendor ID is required"),
  title: z.string().trim().min(4, "PO title must be at least 4 characters"),
  totalAmount: z.number().positive("PO totalAmount must be greater than zero"),
});

export const createGrnSchema = z.object({
  poId: z.string().trim().min(3, "Purchase Order ID is required"),
  sku: z.string().trim().min(3, "SKU is required"),
  receivedQty: z.number().int().positive("Received quantity must be a positive integer"),
});

export const threeWayMatchSchema = z.object({
  poId: z.string().trim().min(3, "Purchase Order ID is required"),
  invoiceAmount: z.number().positive("Invoice amount must be positive"),
  tolerancePct: z.number().min(0).max(10).optional().default(2),
});

export const stockAdjustmentSchema = z.object({
  sku: z.string().trim().min(3, "SKU is required"),
  delta: z.number().int("Delta must be an integer").refine((v) => v !== 0, {
    message: "Delta cannot be zero",
  }),
  reason: z.string().trim().min(3, "Adjustment reason is required"),
});

export const warehouseTransferSchema = z.object({
  sku: z.string().trim().min(3, "SKU is required"),
  fromWarehouse: z.string().trim().min(3, "Source warehouse is required"),
  toWarehouse: z.string().trim().min(3, "Destination warehouse is required"),
  quantity: z.number().int().positive("Transfer quantity must be a positive integer"),
});

export const createSalesOrderSchema = z.object({
  customerName: z.string().trim().min(3, "Customer name is required"),
  sku: z.string().trim().min(3, "SKU is required"),
  quantity: z.number().int().positive("Quantity must be a positive integer"),
  totalAmount: z.number().positive("Sales order amount must be positive"),
});

export const aiQuerySchema = z.object({
  prompt: z.string().trim().min(3, "Prompt must be at least 3 characters").max(1000),
  module: z
    .enum(["executive", "finance", "procurement", "inventory", "sales", "vendors"])
    .default("executive"),
  role: z.string().trim().default("admin"),
  simulateFailure: z.boolean().optional().default(false),
});

export const ragSearchSchema = z.object({
  query: z.string().trim().min(2, "Search query must be at least 2 characters").max(500),
  moduleFilter: z
    .enum(["finance", "procurement", "inventory", "sales", "vendors"])
    .optional(),
  topK: z.number().int().min(1).max(10).optional().default(3),
  role: z.string().trim().optional().default("admin"),
});

export const ragIngestSchema = z.object({
  id: z.string().trim().optional(),
  module: z.enum(["finance", "procurement", "inventory", "sales", "vendors"]),
  title: z.string().trim().min(4, "Document title is required"),
  content: z.string().trim().min(10, "Document content must be at least 10 characters"),
});

export const workflowDecisionSchema = z.object({
  decision: z.enum(["APPROVE", "REJECT"]),
});