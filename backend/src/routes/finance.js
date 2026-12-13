import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createJournalEntrySchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";
import { recordGovernanceEvent } from "../middleware/authRbac.js";
import {
  CHART_OF_ACCOUNTS,
  validateBalancedLines,
  computeTrialBalance,
  analyzeLedgerAnomalies,
} from "../services/financeEngine.js";

const router = Router();

router.get("/chart-of-accounts", (req, res) => {
  res.json({
    success: true,
    count: CHART_OF_ACCOUNTS.length,
    data: CHART_OF_ACCOUNTS,
  });
});

router.get("/trial-balance", (req, res) => {
  const report = computeTrialBalance(store.journalEntries);
  res.json({
    success: true,
    data: report,
  });
});

router.get("/journal-entries", (req, res) => {
  const totalPosted = store.journalEntries
    .filter((j) => j.status === "Posted")
    .reduce((sum, j) => sum + j.amount, 0);

  res.json({
    success: true,
    summary: {
      count: store.journalEntries.length,
      totalPostedAmount: totalPosted,
    },
    data: store.journalEntries,
  });
});

router.post("/journal-entries", (req, res, next) => {
  try {
    const parsed = createJournalEntrySchema.parse(req.body);

    let normalizedLines = parsed.lines;
    let totalAmount = parsed.amount;

    if (!normalizedLines) {
      if (!parsed.debitAccount || !parsed.creditAccount || !parsed.amount) {
        throw new ApiError(
          400,
          "INVALID_JOURNAL_PAYLOAD",
          "Provide either multi-line 'lines' array or 'debitAccount', 'creditAccount', and 'amount'"
        );
      }
      if (parsed.debitAccount === parsed.creditAccount) {
        throw new ApiError(
          422,
          "SAME_ACCOUNT_ERROR",
          "Debit and credit accounts must be distinct for double-entry integrity"
        );
      }
      normalizedLines = [
        { accountCode: parsed.debitAccount, debit: parsed.amount, credit: 0 },
        { accountCode: parsed.creditAccount, debit: 0, credit: parsed.amount },
      ];
    }

    const { totalDebits } = validateBalancedLines(normalizedLines);
    totalAmount = totalDebits;

    const actorEmail = req.user?.email || "system@enterprisex.io";
    const entry = {
      id: `JE-2026-${103 + store.journalEntries.length}`,
      reference: parsed.reference,
      debitAccount: normalizedLines[0].accountCode,
      creditAccount: normalizedLines[normalizedLines.length - 1].accountCode,
      amount: totalAmount,
      lines: normalizedLines,
      status: "Pending Review",
      createdBy: actorEmail,
      createdAt: new Date().toISOString(),
    };

    store.journalEntries.unshift(entry);
    recordGovernanceEvent({
      actor: actorEmail,
      role: req.user?.role || "system",
      action: "JOURNAL_ENTRY_CREATED",
      resourceId: entry.id,
    });

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
});

router.post("/journal-entries/:id/post", (req, res, next) => {
  try {
    const entry = store.journalEntries.find((j) => j.id === req.params.id);
    if (!entry) {
      throw new ApiError(404, "JOURNAL_NOT_FOUND", `Journal entry ${req.params.id} not found`);
    }
    if (entry.status === "Posted") {
      throw new ApiError(409, "ALREADY_POSTED", `Journal entry ${entry.id} is already posted`);
    }

    // Segregation of Duties (SoD): creator cannot self-approve/post their own journal entry
    const approverEmail = req.user?.email || "controller@enterprisex.io";
    if (entry.createdBy && entry.createdBy === approverEmail) {
      throw new ApiError(
        403,
        "SOD_VIOLATION",
        "Segregation of Duties violation: creator cannot post their own journal entry"
      );
    }

    entry.status = "Posted";
    entry.postedBy = approverEmail;
    entry.postedAt = new Date().toISOString();

    recordGovernanceEvent({
      actor: approverEmail,
      role: req.user?.role || "finance",
      action: "JOURNAL_ENTRY_POSTED",
      resourceId: entry.id,
    });

    res.json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
});

router.get("/ai-reconcile", (req, res) => {
  const analysis = analyzeLedgerAnomalies(store.journalEntries);
  res.json({
    success: true,
    data: analysis,
  });
});

export default router;