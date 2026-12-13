import { Router } from "express";
import { store } from "../store/erpStore.js";
import { createJournalEntrySchema } from "../validators/schemas.js";
import { ApiError } from "../middleware/errorHandler.js";

const router = Router();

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
    if (parsed.debitAccount === parsed.creditAccount) {
      throw new ApiError(
        422,
        "SAME_ACCOUNT_ERROR",
        "Debit and credit accounts must be distinct for double-entry integrity"
      );
    }

    const entry = {
      id: `JE-2026-${103 + store.journalEntries.length}`,
      ...parsed,
      status: "Pending Review",
      createdAt: new Date().toISOString(),
    };
    store.journalEntries.unshift(entry);
    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    next(err);
  }
});

export default router;