import { store } from "../store/erpStore.js";
import { computeInventoryValuation } from "./inventoryEngine.js";
import { ApiError } from "../middleware/errorHandler.js";

const workflowRuns = [];

export function resetWorkflowRuns() {
  workflowRuns.length = 0;
}

export function listWorkflowRuns() {
  return workflowRuns;
}

export function runReplenishmentWorkflow({ requestedBy = "admin@enterprisex.io", role = "admin" }) {
  const valuation = computeInventoryValuation(store.inventory);
  const lowItems = valuation.lowStockItems;

  const activeVendor = store.vendors.find((v) => v.status === "Active") || store.vendors[0];
  const primaryItem = lowItems[0] || store.inventory[0];
  const reorderQty = primaryItem ? Math.max((primaryItem.reorderPoint - primaryItem.quantityOnHand) * 2, 100) : 100;
  const estimatedCost = primaryItem ? reorderQty * primaryItem.unitCost : 100000;

  const steps = [
    {
      step: 1,
      name: "INSPECT_INVENTORY_TELEMETRY",
      status: "COMPLETED",
      detail: `Scanned ${valuation.skuCount} SKUs; detected ${lowItems.length} low-stock SKU(s). Primary target: ${primaryItem?.sku} (${primaryItem?.quantityOnHand}/${primaryItem?.reorderPoint}).`,
    },
    {
      step: 2,
      name: "VERIFY_ACTIVE_VENDOR_COMPLIANCE",
      status: "COMPLETED",
      detail: `Selected compliant vendor ${activeVendor?.id} (${activeVendor?.name}, status: ${activeVendor?.status}, SLA: ${activeVendor?.slaScore}%).`,
    },
    {
      step: 3,
      name: "DRAFT_PO_AND_HITL_APPROVAL_GATE",
      status: "AWAITING_HUMAN_APPROVAL",
      detail: `Prepared draft PO for ${reorderQty} units of ${primaryItem?.sku} worth ₹${estimatedCost.toLocaleString("en-IN")}. Requires human approval before creating live PO.`,
    },
  ];

  const run = {
    id: `WF-${500 + workflowRuns.length}`,
    workflowType: "LOW_STOCK_REPLENISHMENT_HITL",
    status: "PENDING_HUMAN_APPROVAL",
    requestedBy,
    requestedRole: role,
    proposal: {
      vendorId: activeVendor?.id,
      sku: primaryItem?.sku,
      quantity: reorderQty,
      estimatedAmount: estimatedCost,
      title: `AI Replenishment PO - ${primaryItem?.sku} (${primaryItem?.name})`,
    },
    citations: [primaryItem?.sku, activeVendor?.id].filter(Boolean),
    steps,
    createdAt: new Date().toISOString(),
    decidedBy: null,
    decidedAt: null,
    resultingPoId: null,
  };

  workflowRuns.unshift(run);
  return run;
}

export function decideWorkflowRun({ workflowId, decision, decidedBy, decidedRole }) {
  const run = workflowRuns.find((w) => w.id === workflowId);
  if (!run) {
    throw new ApiError(404, "WORKFLOW_NOT_FOUND", `Agent workflow run ${workflowId} not found`);
  }
  if (run.status !== "PENDING_HUMAN_APPROVAL") {
    throw new ApiError(
      409,
      "WORKFLOW_ALREADY_DECIDED",
      `Workflow ${run.id} is already in status '${run.status}'`
    );
  }

  const normalizedDecision = String(decision || "").toUpperCase();
  if (!["APPROVE", "REJECT"].includes(normalizedDecision)) {
    throw new ApiError(400, "INVALID_DECISION", "Decision must be either 'APPROVE' or 'REJECT'");
  }

  run.decidedBy = decidedBy;
  run.decidedRole = decidedRole;
  run.decidedAt = new Date().toISOString();

  if (normalizedDecision === "REJECT") {
    run.status = "REJECTED";
    run.steps[2].status = "REJECTED";
    run.steps[2].detail = `Rejected by ${decidedBy} (${decidedRole}); no purchase order was created.`;
    return { workflow: run, createdPo: null };
  }

  // Approved: execute downstream ERP action (create Purchase Order)
  const po = {
    id: `PO-${8844 + store.purchaseOrders.length}`,
    vendorId: run.proposal.vendorId,
    title: run.proposal.title,
    totalAmount: run.proposal.estimatedAmount,
    status: run.proposal.estimatedAmount >= 1000000 ? "Pending Approval" : "Approved",
    sourceWorkflowId: run.id,
    createdAt: new Date().toISOString(),
  };

  store.purchaseOrders.unshift(po);
  run.status = "APPROVED";
  run.resultingPoId = po.id;
  run.steps[2].status = "COMPLETED";
  run.steps[2].detail = `Approved by ${decidedBy} (${decidedRole}); created ${po.id} in Procurement.`;

  return { workflow: run, createdPo: po };
}