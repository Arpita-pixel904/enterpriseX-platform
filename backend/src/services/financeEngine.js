import { ApiError } from "../middleware/errorHandler.js";

export const CHART_OF_ACCOUNTS = [
  { code: "1010-HDFC", name: "HDFC Bank Operating Account", type: "ASSET" },
  { code: "1410-GST-ITC", name: "GST Input Tax Credit Receivable", type: "ASSET" },
  { code: "2100-AP", name: "Trade Accounts Payable", type: "LIABILITY" },
  { code: "2410-TAX", name: "Tax Clearing Payable", type: "LIABILITY" },
  { code: "4010-SALES", name: "Industrial Product Sales Revenue", type: "REVENUE" },
  { code: "5010-COGS", name: "Cost of Goods Sold", type: "EXPENSE" },
];

export function validateBalancedLines(lines) {
  if (!Array.isArray(lines) || lines.length < 2) {
    throw new ApiError(
      400,
      "INSUFFICIENT_JOURNAL_LINES",
      "A double-entry journal requires at least 2 ledger lines"
    );
  }

  let totalDebits = 0;
  let totalCredits = 0;

  for (const line of lines) {
    const accountExists = CHART_OF_ACCOUNTS.some((a) => a.code === line.accountCode);
    if (!accountExists) {
      throw new ApiError(
        404,
        "UNKNOWN_ACCOUNT_CODE",
        `Account code '${line.accountCode}' does not exist in Chart of Accounts`
      );
    }

    const debit = Number(line.debit || 0);
    const credit = Number(line.credit || 0);

    if ((debit > 0 && credit > 0) || (debit === 0 && credit === 0)) {
      throw new ApiError(
        422,
        "INVALID_LINE_SIDEDNESS",
        `Line for ${line.accountCode} must have either positive debit OR positive credit`
      );
    }

    totalDebits += debit;
    totalCredits += credit;
  }

  if (Math.abs(totalDebits - totalCredits) > 0.001) {
    throw new ApiError(
      422,
      "UNBALANCED_JOURNAL_ENTRY",
      `Debits (${totalDebits}) must equal Credits (${totalCredits})`
    );
  }

  return { totalDebits, totalCredits };
}

export function computeTrialBalance(journalEntries) {
  const balances = {};
  for (const acc of CHART_OF_ACCOUNTS) {
    balances[acc.code] = {
      accountCode: acc.code,
      accountName: acc.name,
      accountType: acc.type,
      totalDebit: 0,
      totalCredit: 0,
      netBalance: 0,
    };
  }

  const postedEntries = journalEntries.filter((je) => je.status === "Posted");

  for (const entry of postedEntries) {
    const lines =
      entry.lines && entry.lines.length > 0
        ? entry.lines
        : [
            { accountCode: entry.debitAccount, debit: entry.amount, credit: 0 },
            { accountCode: entry.creditAccount, debit: 0, credit: entry.amount },
          ];

    for (const line of lines) {
      if (!balances[line.accountCode]) continue;
      balances[line.accountCode].totalDebit += Number(line.debit || 0);
      balances[line.accountCode].totalCredit += Number(line.credit || 0);
    }
  }

  let grandDebit = 0;
  let grandCredit = 0;

  const accounts = Object.values(balances).map((row) => {
    grandDebit += row.totalDebit;
    grandCredit += row.totalCredit;
    return {
      ...row,
      netBalance: row.totalDebit - row.totalCredit,
    };
  });

  return {
    postedJournalCount: postedEntries.length,
    grandDebit,
    grandCredit,
    isBalanced: Math.abs(grandDebit - grandCredit) < 0.001,
    accounts,
  };
}

export function analyzeLedgerAnomalies(journalEntries) {
  const pending = journalEntries.filter((j) => j.status === "Pending Review");
  const highValue = journalEntries.filter((j) => Number(j.amount || 0) >= 1000000);

  return {
    pendingCount: pending.length,
    highValueCount: highValue.length,
    recommendations: [
      pending.length > 0
        ? `${pending.length} journal entry(ies) await secondary approver sign-off before Trial Balance inclusion.`
        : "All journal entries are posted and reconciled.",
      highValue.length > 0
        ? `${highValue.length} high-value entry(ies) (>= ₹10,00,000) flagged for controller audit review.`
        : "No high-value threshold alerts triggered.",
    ],
    citations: [...pending.map((p) => p.id), ...highValue.map((h) => h.id)],
  };
}