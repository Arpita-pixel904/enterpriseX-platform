export const ROLES = [
  { id: "admin", label: "ERP Administrator", department: "Enterprise Ops" },
  { id: "finance", label: "Finance Officer", department: "Finance & Accounting" },
  { id: "procurement", label: "Procurement Officer", department: "Supply Chain" },
  { id: "warehouse", label: "Warehouse Operator", department: "Inventory & Logistics" },
  { id: "sales", label: "Sales User", department: "Commercial Sales" },
  { id: "manager", label: "Department Manager", department: "Executive Review" },
];

export const ERP_MODULES = [
  {
    id: "executive",
    name: "Executive Dashboard",
    shortDesc: "Cross-module KPIs, cash position & working capital",
    allowedRoles: ["admin", "manager", "finance", "procurement", "warehouse", "sales"],
    metrics: [
      { label: "Total Revenue (Q4)", value: "₹4.82 Cr", delta: "+14.2%" },
      { label: "Open Payables", value: "₹68.40 L", delta: "-4.1%" },
      { label: "Inventory Valuation", value: "₹2.15 Cr", delta: "+2.8%" },
      { label: "Order Fulfillment", value: "96.4%", delta: "+1.5%" },
    ],
  },
  {
    id: "finance",
    name: "Finance & General Ledger",
    shortDesc: "Chart of accounts, journal entries, invoices & payments",
    allowedRoles: ["admin", "finance", "manager"],
    records: [
      { id: "JE-2026-101", title: "Vendor Settlement - Bharat Steel Corp", amount: "₹12,45,000", status: "Posted", date: "2026-12-10" },
      { id: "INV-2026-449", title: "Customer Invoice - Apex Infra Ltd", amount: "₹28,90,000", status: "Approved", date: "2026-12-11" },
      { id: "JE-2026-102", title: "GST Input Tax Credit Reconciliation", amount: "₹3,18,500", status: "Pending Review", date: "2026-12-12" },
    ],
  },
  {
    id: "procurement",
    name: "Procurement & Vendors",
    shortDesc: "Purchase orders, vendor onboarding & rate contracts",
    allowedRoles: ["admin", "procurement", "manager", "finance"],
    records: [
      { id: "PO-8841", title: "Industrial Bearings & Valves (Batch 4)", amount: "₹8,60,000", status: "Awaiting GRN", date: "2026-12-09" },
      { id: "PO-8842", title: "Packaging Corrugated Cartons", amount: "₹2,15,000", status: "Approved", date: "2026-12-11" },
      { id: "PO-8843", title: "CNC Copper Coils - Urgent Replenishment", amount: "₹15,40,000", status: "Pending Approval", date: "2026-12-12" },
    ],
  },
  {
    id: "inventory",
    name: "Inventory & Warehouse",
    shortDesc: "Goods receipts, stock movements, batch tracking & reorder alerts",
    allowedRoles: ["admin", "warehouse", "procurement", "manager"],
    records: [
      { id: "GRN-5510", title: "Pune Chakan Hub - Inbound PO-8839", amount: "420 Units", status: "Verified", date: "2026-12-10" },
      { id: "STK-9012", title: "SKU-409 Copper Rotor Assembly", amount: "38 Units (Low)", status: "Reorder Triggered", date: "2026-12-12" },
      { id: "MOV-3318", title: "Inter-Warehouse Transfer: Pune -> Mumbai", amount: "150 Units", status: "In Transit", date: "2026-12-12" },
    ],
  },
  {
    id: "sales",
    name: "Sales & Order Management",
    shortDesc: "Customer quotes, sales orders, dispatch & receivables",
    allowedRoles: ["admin", "sales", "manager", "finance"],
    records: [
      { id: "SO-7712", title: "Metro Rail Component Supply", amount: "₹44,00,000", status: "Dispatched", date: "2026-12-08" },
      { id: "SO-7713", title: "Solar Grid Switchgear Order", amount: "₹19,75,000", status: "Confirmed", date: "2026-12-11" },
      { id: "SO-7714", title: "Pune Automation OEM Annual Contract", amount: "₹62,00,000", status: "Draft Quote", date: "2026-12-12" },
    ],
  },
  {
    id: "vendors",
    name: "Vendor Master & Compliance",
    shortDesc: "KYC verification, GSTIN status, SLA scorecards & payment terms",
    allowedRoles: ["admin", "procurement", "finance"],
    records: [
      { id: "VND-104", title: "Bharat Steel & Alloys Pvt Ltd", amount: "SLA 98.2%", status: "Active", date: "Net 30" },
      { id: "VND-119", title: "Sahyadri Logistics & Freight", amount: "SLA 94.5%", status: "Active", date: "Net 15" },
      { id: "VND-127", title: "Deccan Precision Castings", amount: "SLA 86.0%", status: "Under Audit", date: "Net 45" },
    ],
  },
];

export function canAccessModule(roleId, moduleId) {
  const mod = ERP_MODULES.find((m) => m.id === moduleId);
  if (!mod) return false;
  return mod.allowedRoles.includes(roleId);
}