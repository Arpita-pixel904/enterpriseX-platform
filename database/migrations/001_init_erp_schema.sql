-- EnterpriseX ERP Relational + Vector Schema (PostgreSQL 16 + pgvector)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Organization Roles & Users
CREATE TABLE IF NOT EXISTS erp_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    role VARCHAR(40) NOT NULL CHECK (role IN ('admin', 'finance', 'procurement', 'warehouse', 'sales', 'manager')),
    department VARCHAR(100) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Finance: Chart of Accounts & Double-Entry General Ledger
CREATE TABLE IF NOT EXISTS chart_of_accounts (
    account_code VARCHAR(30) PRIMARY KEY,
    account_name VARCHAR(150) NOT NULL,
    account_type VARCHAR(30) NOT NULL CHECK (account_type IN ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE')),
    currency CHAR(3) NOT NULL DEFAULT 'INR',
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS journal_entries (
    id VARCHAR(30) PRIMARY KEY,
    reference VARCHAR(255) NOT NULL,
    posting_date DATE NOT NULL,
    status VARCHAR(30) NOT NULL CHECK (status IN ('Draft', 'Pending Review', 'Posted', 'Reversed')),
    created_by UUID REFERENCES erp_users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    journal_id VARCHAR(30) NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
    account_code VARCHAR(30) NOT NULL REFERENCES chart_of_accounts(account_code),
    debit_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (debit_amount >= 0),
    credit_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (credit_amount >= 0),
    CONSTRAINT chk_single_sided_line CHECK (
        (debit_amount > 0 AND credit_amount = 0) OR
        (credit_amount > 0 AND debit_amount = 0)
    )
);

-- 3. Vendor Master & Compliance
CREATE TABLE IF NOT EXISTS vendors (
    id VARCHAR(30) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    gstin CHAR(15) UNIQUE NOT NULL,
    sla_score NUMERIC(5, 2) NOT NULL DEFAULT 100.00 CHECK (sla_score >= 0 AND sla_score <= 100),
    payment_terms VARCHAR(30) NOT NULL DEFAULT 'Net 30',
    status VARCHAR(30) NOT NULL CHECK (status IN ('Active', 'Under Audit', 'Suspended')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Procurement & Goods Receipt Notes (3-Way Match)
CREATE TABLE IF NOT EXISTS purchase_orders (
    id VARCHAR(30) PRIMARY KEY,
    vendor_id VARCHAR(30) NOT NULL REFERENCES vendors(id),
    title VARCHAR(255) NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL CHECK (total_amount > 0),
    status VARCHAR(30) NOT NULL CHECK (status IN ('Draft', 'Pending Approval', 'Approved', 'Awaiting GRN', 'Closed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Inventory & Warehouse Stock Ledger
CREATE TABLE IF NOT EXISTS inventory_items (
    sku VARCHAR(30) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    warehouse VARCHAR(120) NOT NULL,
    quantity_on_hand INTEGER NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
    reorder_point INTEGER NOT NULL DEFAULT 50 CHECK (reorder_point >= 0),
    unit_cost NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS goods_receipt_notes (
    id VARCHAR(30) PRIMARY KEY,
    po_id VARCHAR(30) NOT NULL REFERENCES purchase_orders(id),
    sku VARCHAR(30) NOT NULL REFERENCES inventory_items(sku),
    received_qty INTEGER NOT NULL CHECK (received_qty > 0),
    verified_by UUID REFERENCES erp_users(id),
    received_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stock_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    sku VARCHAR(30) NOT NULL REFERENCES inventory_items(sku),
    movement_type VARCHAR(30) NOT NULL CHECK (movement_type IN ('GRN_IN', 'SALES_OUT', 'ADJUSTMENT', 'TRANSFER')),
    quantity_delta INTEGER NOT NULL CHECK (quantity_delta <> 0),
    reference_doc VARCHAR(50) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Sales & Order Management
CREATE TABLE IF NOT EXISTS sales_orders (
    id VARCHAR(30) PRIMARY KEY,
    customer_name VARCHAR(200) NOT NULL,
    sku VARCHAR(30) NOT NULL REFERENCES inventory_items(sku),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    total_amount NUMERIC(15, 2) NOT NULL CHECK (total_amount > 0),
    status VARCHAR(30) NOT NULL CHECK (status IN ('Draft Quote', 'Confirmed', 'Dispatched', 'Invoiced', 'Cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. AI & Agentic Engineering Extensions (pgvector Grounding + Audit Trail)
CREATE TABLE IF NOT EXISTS erp_knowledge_embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    module VARCHAR(40) NOT NULL,
    source_doc_id VARCHAR(50) NOT NULL,
    allowed_roles TEXT[] NOT NULL,
    content_chunk TEXT NOT NULL,
    embedding vector(1536),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS ai_audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_role VARCHAR(40) NOT NULL,
    module VARCHAR(40) NOT NULL,
    prompt_text TEXT NOT NULL,
    model_used VARCHAR(80) NOT NULL,
    citations TEXT[] NOT NULL DEFAULT '{}',
    latency_ms INTEGER NOT NULL DEFAULT 0,
    fallback_triggered BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_po_vendor_status ON purchase_orders(vendor_id, status);
CREATE INDEX IF NOT EXISTS idx_sales_sku_status ON sales_orders(sku, status);
CREATE INDEX IF NOT EXISTS idx_stock_movements_sku ON stock_movements(sku, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_audit_module ON ai_audit_logs(module, created_at DESC);