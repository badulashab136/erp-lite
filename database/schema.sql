-- ERP Lite: core schema (PostgreSQL)
-- Start clean. Multi-company, tax regimes as data, GST-ready nullable fields.
-- Run with: psql -d erp_lite -f database/schema.sql

BEGIN;

-- ---------------------------------------------------------------
-- Companies and tax regimes
-- ---------------------------------------------------------------
CREATE TABLE tax_regimes (
    code            text PRIMARY KEY,            -- e.g. 'KSA_VAT', 'IN_GST'
    name            text NOT NULL,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tax_rates (
    id              bigserial PRIMARY KEY,
    regime_code     text NOT NULL REFERENCES tax_regimes(code),
    code            text NOT NULL,               -- e.g. 'VAT15', 'GST18_CGST9'
    name            text NOT NULL,
    rate_percent    numeric(5,2) NOT NULL CHECK (rate_percent >= 0),
    is_active       boolean NOT NULL DEFAULT true,
    UNIQUE (regime_code, code)
);

CREATE TABLE companies (
    id                bigserial PRIMARY KEY,
    name_en           text NOT NULL,
    country           char(2) NOT NULL,          -- 'SA', 'IN'
    currency          char(3) NOT NULL,          -- 'SAR', 'INR'
    tax_regime_code   text NOT NULL REFERENCES tax_regimes(code),
    fiscal_year_start date NOT NULL DEFAULT '2026-01-01',
    gstin             text,                       -- nullable, used later for India
    state_code        text,                       -- nullable, used later for India
    created_at        timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Users and roles (access enforced in Laravel policies)
-- ---------------------------------------------------------------
CREATE TABLE users (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    name            text NOT NULL,
    email           text NOT NULL UNIQUE,
    password_hash   text NOT NULL,
    role            text NOT NULL CHECK (role IN ('admin', 'sales', 'warehouse', 'accountant')),
    is_active       boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Customers and suppliers
-- ---------------------------------------------------------------
CREATE TABLE customers (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    name            text NOT NULL,
    phone           text,
    email           text,
    address         text,
    gstin           text,                        -- nullable, for India later
    state_code      text,                        -- nullable, for India later
    is_active       boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE suppliers (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    name            text NOT NULL,
    phone           text,
    email           text,
    address         text,
    gstin           text,
    is_active       boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------
-- Products and stock
-- ---------------------------------------------------------------
CREATE TABLE products (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    sku             text NOT NULL,
    name            text NOT NULL,
    unit            text NOT NULL DEFAULT 'pcs',
    sale_price      numeric(14,2) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
    cost_price      numeric(14,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
    tax_rate_id     bigint REFERENCES tax_rates(id),
    product_type    text NOT NULL DEFAULT 'finished' CHECK (product_type IN ('raw', 'semi_finished', 'finished')),
    hsn_code        text,                        -- nullable, for India later
    reorder_level   numeric(14,3) NOT NULL DEFAULT 0,
    is_active       boolean NOT NULL DEFAULT true,
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (company_id, sku)
);

-- Stock is a ledger: quantity on hand = SUM(qty_change) per product.
CREATE TABLE stock_movements (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    product_id      bigint NOT NULL REFERENCES products(id),
    qty_change      numeric(14,3) NOT NULL CHECK (qty_change <> 0),
    movement_type   text NOT NULL CHECK (movement_type IN ('receipt', 'sale', 'adjustment', 'return')),
    reference_type  text,                        -- e.g. 'invoice', 'purchase'
    reference_id    bigint,
    created_by      bigint REFERENCES users(id),
    created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX stock_movements_product_idx ON stock_movements (company_id, product_id);

-- ---------------------------------------------------------------
-- Document numbering: one row per company and document type.
-- next_document_number() locks the row, so two users never get the same number.
-- ---------------------------------------------------------------
CREATE TABLE number_sequences (
    company_id      bigint NOT NULL REFERENCES companies(id),
    doc_type        text NOT NULL,               -- 'INV', 'QUO', 'PO'
    prefix          text NOT NULL,               -- e.g. 'INV-2026-'
    next_value      bigint NOT NULL DEFAULT 1,
    PRIMARY KEY (company_id, doc_type)
);

CREATE OR REPLACE FUNCTION next_document_number(p_company bigint, p_doc_type text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
    v_prefix text;
    v_value  bigint;
BEGIN
    UPDATE number_sequences
       SET next_value = next_value + 1
     WHERE company_id = p_company AND doc_type = p_doc_type
     RETURNING prefix, next_value - 1 INTO v_prefix, v_value;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'No number sequence for company % and type %', p_company, p_doc_type;
    END IF;

    RETURN v_prefix || lpad(v_value::text, 5, '0');
END;
$$;

-- ---------------------------------------------------------------
-- Sales invoices and lines
-- ---------------------------------------------------------------
CREATE TABLE invoices (
    id              bigserial PRIMARY KEY,
    company_id      bigint NOT NULL REFERENCES companies(id),
    customer_id     bigint NOT NULL REFERENCES customers(id),
    invoice_number  text NOT NULL,
    invoice_date    date NOT NULL DEFAULT current_date,
    due_date        date,
    status          text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'issued', 'partially_paid', 'paid', 'void')),
    subtotal        numeric(14,2) NOT NULL DEFAULT 0,
    tax_total       numeric(14,2) NOT NULL DEFAULT 0,
    grand_total     numeric(14,2) NOT NULL DEFAULT 0,
    amount_paid     numeric(14,2) NOT NULL DEFAULT 0,
    created_by      bigint REFERENCES users(id),
    created_at      timestamptz NOT NULL DEFAULT now(),
    UNIQUE (company_id, invoice_number)
);

CREATE TABLE invoice_lines (
    id              bigserial PRIMARY KEY,
    invoice_id      bigint NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    product_id      bigint NOT NULL REFERENCES products(id),
    description     text,
    quantity        numeric(14,3) NOT NULL CHECK (quantity > 0),
    unit_price      numeric(14,2) NOT NULL CHECK (unit_price >= 0),
    tax_rate_id     bigint REFERENCES tax_rates(id),
    line_subtotal   numeric(14,2) NOT NULL,
    line_tax        numeric(14,2) NOT NULL DEFAULT 0,
    line_total      numeric(14,2) NOT NULL
);

COMMIT;
