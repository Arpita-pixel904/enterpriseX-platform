INSERT INTO chart_of_accounts (account_code, account_name, account_type) VALUES
('1010-HDFC', 'HDFC Bank Operating Account', 'ASSET'),
('1410-GST-ITC', 'GST Input Tax Credit Receivable', 'ASSET'),
('2100-AP', 'Trade Accounts Payable', 'LIABILITY'),
('2410-TAX', 'Tax Clearing Payable', 'LIABILITY'),
('4010-SALES', 'Industrial Product Sales Revenue', 'REVENUE'),
('5010-COGS', 'Cost of Goods Sold', 'EXPENSE')
ON CONFLICT (account_code) DO NOTHING;

INSERT INTO vendors (id, name, gstin, sla_score, payment_terms, status) VALUES
('VND-104', 'Bharat Steel & Alloys Pvt Ltd', '27AABCB1234F1Z5', 98.20, 'Net 30', 'Active'),
('VND-119', 'Sahyadri Logistics & Freight', '27AAACS5678M1Z2', 94.50, 'Net 15', 'Active'),
('VND-127', 'Deccan Precision Castings', '27AAACD9012K1Z9', 86.00, 'Net 45', 'Under Audit')
ON CONFLICT (id) DO NOTHING;

INSERT INTO inventory_items (sku, name, warehouse, quantity_on_hand, reorder_point, unit_cost) VALUES
('SKU-409', 'Copper Rotor Assembly', 'Pune Chakan Hub', 38, 100, 4200.00),
('SKU-512', 'Industrial Ball Bearing 6205', 'Pune Chakan Hub', 640, 200, 350.00)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO journal_entries (id, reference, posting_date, status) VALUES
('JE-2026-101', 'Vendor Settlement - Bharat Steel Corp', '2026-12-10', 'Posted'),
('JE-2026-102', 'GST Input Tax Credit Reconciliation', '2026-12-12', 'Pending Review')
ON CONFLICT (id) DO NOTHING;

INSERT INTO journal_lines (journal_id, account_code, debit_amount, credit_amount) VALUES
('JE-2026-101', '2100-AP', 1245000.00, 0.00),
('JE-2026-101', '1010-HDFC', 0.00, 1245000.00);

INSERT INTO purchase_orders (id, vendor_id, title, total_amount, status) VALUES
('PO-8841', 'VND-104', 'Industrial Bearings & Valves (Batch 4)', 860000.00, 'Awaiting GRN'),
('PO-8843', 'VND-127', 'CNC Copper Coils - Urgent Replenishment', 1540000.00, 'Pending Approval')
ON CONFLICT (id) DO NOTHING;

INSERT INTO sales_orders (id, customer_name, sku, quantity, total_amount, status) VALUES
('SO-7712', 'Metro Rail Corp', 'SKU-512', 200, 4400000.00, 'Dispatched'),
('SO-7713', 'Solar Grid Switchgear Ltd', 'SKU-409', 15, 1975000.00, 'Confirmed')
ON CONFLICT (id) DO NOTHING;