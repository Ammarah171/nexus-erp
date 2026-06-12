-- ============================================================
--  NexusERP  —  001_create_tables.sql
--  Run once against a blank "nexus_erp" database.
--  Idempotent: uses IF NOT EXISTS throughout.
-- ============================================================

-- ── Extensions ───────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()

-- ── Users (auth) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(120)        NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT                NOT NULL,
  role          VARCHAR(20)         NOT NULL DEFAULT 'staff'
                  CHECK (role IN ('admin','manager','staff')),
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- ── Employees (HRMS) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS employees (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(120)        NOT NULL,
  email         VARCHAR(255) UNIQUE NOT NULL,
  department    VARCHAR(80)         NOT NULL,
  role          VARCHAR(80)         NOT NULL,
  salary        NUMERIC(12,2)       NOT NULL CHECK (salary >= 0),
  status        VARCHAR(20)         NOT NULL DEFAULT 'active'
                  CHECK (status IN ('active','on_leave','inactive')),
  joined_at     DATE                NOT NULL DEFAULT CURRENT_DATE,
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- ── Inventory ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS inventory (
  id            SERIAL PRIMARY KEY,
  name          VARCHAR(180)        NOT NULL,
  sku           VARCHAR(60)  UNIQUE NOT NULL,
  category      VARCHAR(80),
  stock_qty     INTEGER             NOT NULL DEFAULT 0  CHECK (stock_qty >= 0),
  min_stock     INTEGER             NOT NULL DEFAULT 5  CHECK (min_stock >= 0),
  unit_cost     NUMERIC(12,2)       NOT NULL CHECK (unit_cost >= 0),
  unit_price    NUMERIC(12,2)       NOT NULL CHECK (unit_price >= 0),
  supplier      VARCHAR(120),
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- ── Stock movements (audit log) ───────────────────────────
CREATE TABLE IF NOT EXISTS stock_movements (
  id            SERIAL PRIMARY KEY,
  inventory_id  INTEGER             NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
  delta         INTEGER             NOT NULL,   -- positive = in, negative = out
  reason        VARCHAR(60)         NOT NULL DEFAULT 'manual',
  performed_by  INTEGER             REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- ── Purchase Orders (procurement) ────────────────────────
CREATE TABLE IF NOT EXISTS purchase_orders (
  id             SERIAL PRIMARY KEY,
  supplier       VARCHAR(120)       NOT NULL,
  status         VARCHAR(20)        NOT NULL DEFAULT 'draft'
                   CHECK (status IN ('draft','pending','in_transit','received','cancelled')),
  total_amount   NUMERIC(14,2)      NOT NULL DEFAULT 0,
  order_date     DATE               NOT NULL DEFAULT CURRENT_DATE,
  expected_date  DATE,
  notes          TEXT,
  created_by     INTEGER            REFERENCES users(id) ON DELETE SET NULL,
  created_at     TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS po_items (
  id            SERIAL PRIMARY KEY,
  po_id         INTEGER             NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id    INTEGER             NOT NULL REFERENCES inventory(id),
  quantity      INTEGER             NOT NULL CHECK (quantity > 0),
  unit_cost     NUMERIC(12,2)       NOT NULL CHECK (unit_cost >= 0),
  line_total    NUMERIC(14,2)       NOT NULL
);

-- ── Invoices (sales) ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS invoices (
  id              SERIAL PRIMARY KEY,
  customer_name   VARCHAR(180)      NOT NULL,
  salesperson_id  INTEGER           REFERENCES employees(id) ON DELETE SET NULL,
  invoice_date    DATE              NOT NULL DEFAULT CURRENT_DATE,
  due_date        DATE,
  status          VARCHAR(20)       NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft','pending','paid','overdue','cancelled')),
  subtotal        NUMERIC(14,2)     NOT NULL DEFAULT 0,
  tax             NUMERIC(14,2)     NOT NULL DEFAULT 0,
  total           NUMERIC(14,2)     NOT NULL DEFAULT 0,
  notes           TEXT,
  created_at      TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS invoice_items (
  id            SERIAL PRIMARY KEY,
  invoice_id    INTEGER             NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  product_id    INTEGER             NOT NULL REFERENCES inventory(id),
  quantity      INTEGER             NOT NULL CHECK (quantity > 0),
  unit_price    NUMERIC(12,2)       NOT NULL CHECK (unit_price >= 0),
  line_total    NUMERIC(14,2)       NOT NULL
);

-- ── Chart of accounts ────────────────────────────────────
CREATE TABLE IF NOT EXISTS accounts (
  id            SERIAL PRIMARY KEY,
  code          VARCHAR(20)  UNIQUE NOT NULL,
  name          VARCHAR(120)        NOT NULL,
  type          VARCHAR(20)         NOT NULL
                  CHECK (type IN ('Asset','Liability','Equity','Revenue','Expense')),
  balance       NUMERIC(16,2)       NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

-- ── Journal entries (double-entry accounting) ────────────
CREATE TABLE IF NOT EXISTS journal_entries (
  id            SERIAL PRIMARY KEY,
  description   TEXT                NOT NULL,
  entry_date    DATE                NOT NULL DEFAULT CURRENT_DATE,
  created_by    INTEGER             REFERENCES users(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ         NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS journal_lines (
  id            SERIAL PRIMARY KEY,
  journal_id    INTEGER             NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
  account_id    INTEGER             NOT NULL REFERENCES accounts(id),
  debit         NUMERIC(14,2)       NOT NULL DEFAULT 0,
  credit        NUMERIC(14,2)       NOT NULL DEFAULT 0
);

-- ── Indexes for common queries ────────────────────────────
CREATE INDEX IF NOT EXISTS idx_employees_dept    ON employees(department);
CREATE INDEX IF NOT EXISTS idx_employees_status  ON employees(status);
CREATE INDEX IF NOT EXISTS idx_inventory_sku     ON inventory(sku);
CREATE INDEX IF NOT EXISTS idx_inventory_low     ON inventory(stock_qty, min_stock);
CREATE INDEX IF NOT EXISTS idx_invoices_status   ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_date     ON invoices(invoice_date DESC);
CREATE INDEX IF NOT EXISTS idx_po_status         ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_movements_inv     ON stock_movements(inventory_id);

-- ── Auto-update updated_at helper ────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$;

DO $$ DECLARE t TEXT;
BEGIN
  FOR t IN VALUES ('users'),('employees'),('inventory'),
                  ('purchase_orders'),('invoices')
  LOOP
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%1$s_updated ON %1$s;
       CREATE TRIGGER trg_%1$s_updated
       BEFORE UPDATE ON %1$s
       FOR EACH ROW EXECUTE FUNCTION set_updated_at();', t
    );
  END LOOP;
END $$;