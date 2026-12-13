const initialState = () => ({
  vendors: [
    {
      id: "VND-104",
      name: "Bharat Steel & Alloys Pvt Ltd",
      gstin: "27AABCB1234F1Z5",
      slaScore: 98.2,
      paymentTerms: "Net 30",
      status: "Active",
    },
    {
      id: "VND-119",
      name: "Sahyadri Logistics & Freight",
      gstin: "27AAACS5678M1Z2",
      slaScore: 94.5,
      paymentTerms: "Net 15",
      status: "Active",
    },
    {
      id: "VND-127",
      name: "Deccan Precision Castings",
      gstin: "27AAACD9012K1Z9",
      slaScore: 86.0,
      paymentTerms: "Net 45",
      status: "Under Audit",
    },
  ],
  journalEntries: [
    {
      id: "JE-2026-101",
      reference: "Vendor Settlement - Bharat Steel Corp",
      debitAccount: "2100-AP",
      creditAccount: "1010-HDFC",
      amount: 1245000,
      lines: [
        { accountCode: "2100-AP", debit: 1245000, credit: 0 },
        { accountCode: "1010-HDFC", debit: 0, credit: 1245000 },
      ],
      status: "Posted",
      createdBy: "finance@enterprisex.io",
      createdAt: "2026-12-10T10:00:00Z",
    },
    {
      id: "JE-2026-102",
      reference: "GST Input Tax Credit Reconciliation",
      debitAccount: "1410-GST-ITC",
      creditAccount: "2410-TAX",
      amount: 318500,
      lines: [
        { accountCode: "1410-GST-ITC", debit: 318500, credit: 0 },
        { accountCode: "2410-TAX", debit: 0, credit: 318500 },
      ],
      status: "Pending Review",
      createdBy: "finance@enterprisex.io",
      createdAt: "2026-12-12T11:30:00Z",
    },
  ],
  purchaseOrders: [
    {
      id: "PO-8841",
      vendorId: "VND-104",
      title: "Industrial Bearings & Valves (Batch 4)",
      totalAmount: 860000,
      status: "Awaiting GRN",
      createdAt: "2026-12-09T09:15:00Z",
    },
    {
      id: "PO-8843",
      vendorId: "VND-127",
      title: "CNC Copper Coils - Urgent Replenishment",
      totalAmount: 1540000,
      status: "Pending Approval",
      createdAt: "2026-12-12T14:20:00Z",
    },
  ],
  inventory: [
    {
      sku: "SKU-409",
      name: "Copper Rotor Assembly",
      warehouse: "Pune Chakan Hub",
      quantityOnHand: 38,
      reorderPoint: 100,
      unitCost: 4200,
    },
    {
      sku: "SKU-512",
      name: "Industrial Ball Bearing 6205",
      warehouse: "Pune Chakan Hub",
      quantityOnHand: 640,
      reorderPoint: 200,
      unitCost: 350,
    },
  ],
  salesOrders: [
    {
      id: "SO-7712",
      customerName: "Metro Rail Corp",
      sku: "SKU-512",
      quantity: 200,
      totalAmount: 4400000,
      status: "Dispatched",
      createdAt: "2026-12-08T12:00:00Z",
    },
    {
      id: "SO-7713",
      customerName: "Solar Grid Switchgear Ltd",
      sku: "SKU-409",
      quantity: 15,
      totalAmount: 1975000,
      status: "Confirmed",
      createdAt: "2026-12-11T16:45:00Z",
    },
  ],
});

export const store = initialState();

export function resetStore() {
  const fresh = initialState();
  store.vendors = fresh.vendors;
  store.journalEntries = fresh.journalEntries;
  store.purchaseOrders = fresh.purchaseOrders;
  store.inventory = fresh.inventory;
  store.salesOrders = fresh.salesOrders;
}