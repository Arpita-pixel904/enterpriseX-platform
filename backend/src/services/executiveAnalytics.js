import { store } from "../store/erpStore.js";
import { computeTrialBalance } from "./financeEngine.js";
import { analyzeProcurementRisks } from "./procurementEngine.js";
import { computeInventoryValuation } from "./inventoryEngine.js";
import { analyzeSalesPipeline } from "./salesEngine.js";
import { runAiEvaluationSuite } from "./aiEvaluator.js";
import { getSecurityPostureSummary } from "../middleware/securityHardening.js";
import { listEvents, listAiEventAlerts } from "./erpEventBus.js";

export async function buildExecutiveOverview() {
  const trialBalance = computeTrialBalance(store.journalEntries);
  const procurementRisk = analyzeProcurementRisks(store);
  const inventoryVal = computeInventoryValuation(store.inventory);
  const salesPipeline = analyzeSalesPipeline(store);
  const aiEval = await runAiEvaluationSuite();
  const security = getSecurityPostureSummary();

  const openPayables = store.purchaseOrders
    .filter((p) => ["Pending Approval", "Approved", "Awaiting GRN"].includes(p.status))
    .reduce((sum, p) => sum + p.totalAmount, 0);

  return {
    generatedAt: new Date().toISOString(),
    kpis: {
      recognizedRevenueInr: salesPipeline.recognizedRevenue,
      openSalesPipelineInr: salesPipeline.openPipelineValue,
      openProcurementCommitmentsInr: openPayables,
      inventoryValuationInr: inventoryVal.totalValuation,
      trialBalanceVerified: trialBalance.isBalanced,
      postedJournalCount: trialBalance.postedJournalCount,
      lowStockSkuCount: inventoryVal.lowStockCount,
      flaggedVendorCount: procurementRisk.flaggedVendors.length,
    },
    governanceAndAi: {
      aiQualityGatePassed: aiEval.qualityGate.passed,
      aiPassRatePct: aiEval.metrics.passRatePct,
      securityPassRatePct: aiEval.metrics.securityPassRatePct,
      dlpActive: security.dlpPatternsActive.length > 0,
      domainEventsPublished: listEvents().length,
      activeAiEventAlerts: listAiEventAlerts().length,
    },
    actionItems: [
      ...procurementRisk.recommendations,
      ...salesPipeline.recommendations,
      inventoryVal.lowStockCount > 0
        ? `${inventoryVal.lowStockCount} SKU(s) require immediate replenishment review.`
        : "All warehouse inventory SKUs are above safety reorder thresholds.",
    ],
  };
}