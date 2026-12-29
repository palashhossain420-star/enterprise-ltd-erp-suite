-- =============================================================================
-- ENTERPRISE LTD. — Group of Industry ERP Suite
-- PostgreSQL 16 Production Schema (Multi-Company, RBAC, CORE-10 GL, BD RMG HRM,
-- 9-Section Live Production, LC, NBR Mushak, Treasury, Attachments & Audit)
-- Language: English Only (per .agents/rules/erp-invariants.md)
-- =============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- =============================================================================
-- 1. DOMAIN ENUMS
-- =============================================================================

CREATE TYPE approval_status AS ENUM (
    'DRAFT',
    'CHECKED',
    'APPROVED',
    'POSTED',
    'REJECTED'
);

CREATE TYPE account_type AS ENUM (
    'ASSET',
    'LIABILITY',
    'EQUITY',
    'REVENUE',
    'EXPENSE'
);

CREATE TYPE voucher_type AS ENUM (
    'JV', -- Journal Voucher
    'PV', -- Payment Voucher
    'RV', -- Receipt Voucher
    'TV', -- Transfer / Inter-Company Voucher
    'CV'  -- Contra Voucher
);

CREATE TYPE worker_attendance_status AS ENUM (
    'PRESENT',
    'ABSENT',
    'LEAVE',
    'INACTIVE'
);

CREATE TYPE efficiency_alert_level AS ENUM (
    'GREEN', -- >= 90%
    'AMBER', -- 75% - 89.99%
    'RED'    -- < 75%
);

CREATE TYPE hr_form_type AS ENUM (
    'WARNING_LETTER',
    'SHOW_CAUSE_NOTICE',
    'NOC',
    'SALARY_CERTIFICATE',
    'APPOINTMENT_LETTER',
    'EXPERIENCE_CERTIFICATE',
    'RESIGNATION_ACCEPTANCE',
    'LEAVE_APPLICATION'
);

CREATE TYPE gate_pass_type AS ENUM (
    'RGP',     -- Returnable Gate Pass
    'NRGP',    -- Non-Returnable Gate Pass
    'VISITOR', -- Visitor Entry Pass
    'VEHICLE'  -- Vehicle Gate In/Out
);

CREATE TYPE lc_doc_type AS ENUM (
    'MASTER_LC',
    'BTB_LC',
    'COMMERCIAL_INVOICE',
    'PACKING_LIST',
    'BILL_OF_LADING',
    'CUSTOMS_CNF'
);

CREATE TYPE mushak_form_type AS ENUM (
    'MUSHAK_6_3',
    'MUSHAK_6_6_VDS',
    'MUSHAK_9_1_VAT',
    'TDS_AIT_CHALLAN',
    'CORPORATE_TAX'
);

CREATE TYPE treasury_instrument_type AS ENUM (
    'LTR',
    'EDF',
    'OD_CC',
    'FDR',
    'PDC_CHEQUE',
    'BANK_RECON'
);

-- =============================================================================
-- 2. MULTI-COMPANY, CONSOLIDATION & FX RATES
-- =============================================================================

CREATE TABLE companies (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(32) NOT NULL UNIQUE,
    name                VARCHAR(160) NOT NULL,
    legal_name          VARCHAR(200) NOT NULL,
    industry_sector     VARCHAR(80) NOT NULL,
    is_group_parent     BOOLEAN NOT NULL DEFAULT FALSE,
    base_currency       CHAR(3) NOT NULL DEFAULT 'USD',
    local_currency      CHAR(3) NOT NULL DEFAULT 'BDT',
    bin_vat_no          VARCHAR(64),
    tin_no              VARCHAR(64),
    registered_address  TEXT,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE fx_rates (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    base_currency       CHAR(3) NOT NULL DEFAULT 'USD',
    quote_currency      CHAR(3) NOT NULL DEFAULT 'BDT',
    rate                NUMERIC(14, 4) NOT NULL CHECK (rate > 0),
    effective_date      DATE NOT NULL,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (base_currency, quote_currency, effective_date)
);

CREATE TABLE intercompany_transactions (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no            VARCHAR(64) NOT NULL UNIQUE,
    from_company_id         UUID NOT NULL REFERENCES companies(id),
    to_company_id           UUID NOT NULL REFERENCES companies(id),
    transaction_date        DATE NOT NULL,
    description             TEXT NOT NULL,
    transfer_price_usd      NUMERIC(18, 2) NOT NULL CHECK (transfer_price_usd > 0),
    elimination_status      VARCHAR(24) NOT NULL DEFAULT 'PENDING'
                            CHECK (elimination_status IN ('PENDING', 'ELIMINATED', 'DISPUTED')),
    approval_status         approval_status NOT NULL DEFAULT 'DRAFT',
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (from_company_id <> to_company_id)
);

-- =============================================================================
-- 3. ERP MODULE CATALOG, RBAC & AUTHENTICATION
-- =============================================================================

CREATE TABLE erp_modules (
    module_key          VARCHAR(64) PRIMARY KEY,
    module_number       SMALLINT NOT NULL UNIQUE CHECK (module_number BETWEEN 1 AND 34),
    name                VARCHAR(120) NOT NULL,
    domain_group        VARCHAR(64) NOT NULL,
    icon_name           VARCHAR(64) NOT NULL,
    description         TEXT NOT NULL,
    submodules          JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_priority         BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE roles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code                VARCHAR(40) NOT NULL UNIQUE,
    name                VARCHAR(100) NOT NULL,
    description         TEXT,
    is_system_role      BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE role_permissions (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    role_id             UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    module_key          VARCHAR(64) NOT NULL REFERENCES erp_modules(module_key) ON DELETE CASCADE,
    can_view            BOOLEAN NOT NULL DEFAULT FALSE,
    can_create          BOOLEAN NOT NULL DEFAULT FALSE,
    can_edit            BOOLEAN NOT NULL DEFAULT FALSE,
    can_approve         BOOLEAN NOT NULL DEFAULT FALSE,
    can_delete          BOOLEAN NOT NULL DEFAULT FALSE,
    UNIQUE (role_id, module_key)
);

CREATE TABLE users (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    role_id             UUID NOT NULL REFERENCES roles(id),
    employee_code       VARCHAR(40) UNIQUE,
    full_name           VARCHAR(120) NOT NULL,
    email               VARCHAR(160) NOT NULL UNIQUE,
    password_hash       TEXT NOT NULL,
    department          VARCHAR(80),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at       TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 4. IMMUTABLE AUDIT LOGS (APPEND-ONLY)
-- =============================================================================

CREATE TABLE audit_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID REFERENCES companies(id),
    user_id             UUID REFERENCES users(id),
    ip_address          INET,
    module_key          VARCHAR(64) NOT NULL,
    entity_type         VARCHAR(80) NOT NULL,
    entity_id           VARCHAR(120) NOT NULL,
    action              VARCHAR(48) NOT NULL,
    old_data            JSONB,
    new_data            JSONB,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_company_created ON audit_logs (company_id, created_at DESC);
CREATE INDEX idx_audit_logs_module_entity ON audit_logs (module_key, entity_type, entity_id);
CREATE INDEX idx_audit_logs_user ON audit_logs (user_id, created_at DESC);

CREATE OR REPLACE FUNCTION prevent_audit_log_mutation()
RETURNS TRIGGER AS $$
BEGIN
    RAISE EXCEPTION 'audit_logs is immutable: % operations are forbidden', TG_OP;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_audit_logs_immutable
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW
    EXECUTE FUNCTION prevent_audit_log_mutation();

-- =============================================================================
-- 5. CENTRAL ATTACHMENTS & PRINT STUDIO PROFILES
-- =============================================================================

CREATE TABLE attachments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    module_key          VARCHAR(64) NOT NULL REFERENCES erp_modules(module_key),
    record_id           VARCHAR(120) NOT NULL,
    file_name           VARCHAR(255) NOT NULL,
    file_url            TEXT NOT NULL,
    mime_type           VARCHAR(120) NOT NULL,
    file_size_bytes     BIGINT NOT NULL CHECK (file_size_bytes >= 0),
    uploaded_by         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_attachments_lookup ON attachments (company_id, module_key, record_id);

CREATE TABLE printer_profiles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    profile_code        VARCHAR(40) NOT NULL UNIQUE,
    profile_name        VARCHAR(120) NOT NULL,
    paper_format        VARCHAR(40) NOT NULL
                        CHECK (paper_format IN (
                            'CR80_PVC_ID',
                            'A4_PORTRAIT',
                            'LEGAL_LANDSCAPE',
                            'THERMAL_80MM',
                            'BARCODE_38X25MM',
                            'BARCODE_50X25MM'
                        )),
    width_mm            NUMERIC(8, 2) NOT NULL,
    height_mm           NUMERIC(8, 2) NOT NULL,
    dpi                 INTEGER NOT NULL DEFAULT 300,
    orientation         VARCHAR(16) NOT NULL DEFAULT 'PORTRAIT'
                        CHECK (orientation IN ('PORTRAIT', 'LANDSCAPE')),
    css_page_rule       TEXT NOT NULL,
    is_default          BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 6. MODULE 01: CORE-10 FINANCIAL MANAGEMENT & GENERAL LEDGER
-- =============================================================================

CREATE TABLE chart_of_accounts (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    account_code        VARCHAR(24) NOT NULL,
    account_name        VARCHAR(160) NOT NULL,
    account_type        account_type NOT NULL,
    sub_category        VARCHAR(80) NOT NULL,
    parent_id           UUID REFERENCES chart_of_accounts(id),
    normal_balance      VARCHAR(6) NOT NULL CHECK (normal_balance IN ('DEBIT', 'CREDIT')),
    is_intercompany     BOOLEAN NOT NULL DEFAULT FALSE,
    is_control_account  BOOLEAN NOT NULL DEFAULT FALSE,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (company_id, account_code)
);

CREATE TABLE gl_vouchers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    voucher_no          VARCHAR(40) NOT NULL UNIQUE,
    voucher_type        voucher_type NOT NULL,
    voucher_date        DATE NOT NULL,
    fiscal_period       VARCHAR(16) NOT NULL, -- e.g. '2026-04'
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    fx_rate             NUMERIC(14, 4) NOT NULL DEFAULT 1.0000 CHECK (fx_rate > 0),
    category            VARCHAR(64) NOT NULL DEFAULT 'General Ledger',
    narration           TEXT NOT NULL,
    total_debit         NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (total_debit >= 0),
    total_credit        NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (total_credit >= 0),
    status              approval_status NOT NULL DEFAULT 'DRAFT',
    is_intercompany     BOOLEAN NOT NULL DEFAULT FALSE,
    maker_id            UUID REFERENCES users(id),
    checker_id          UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    checked_at          TIMESTAMPTZ,
    approved_at         TIMESTAMPTZ,
    posted_at           TIMESTAMPTZ,
    rejection_reason    TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_gl_vouchers_company_date ON gl_vouchers (company_id, voucher_date DESC);
CREATE INDEX idx_gl_vouchers_status ON gl_vouchers (status);

CREATE TABLE gl_voucher_lines (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id          UUID NOT NULL REFERENCES gl_vouchers(id) ON DELETE CASCADE,
    line_no             SMALLINT NOT NULL CHECK (line_no > 0),
    account_id          UUID NOT NULL REFERENCES chart_of_accounts(id),
    cost_center         VARCHAR(64),
    description         TEXT NOT NULL,
    debit_amount        NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (debit_amount >= 0),
    credit_amount       NUMERIC(18, 2) NOT NULL DEFAULT 0.00 CHECK (credit_amount >= 0),
    partner_company_id  UUID REFERENCES companies(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (voucher_id, line_no),
    CHECK (
        (debit_amount > 0 AND credit_amount = 0)
        OR (credit_amount > 0 AND debit_amount = 0)
    )
);

CREATE INDEX idx_gl_voucher_lines_voucher ON gl_voucher_lines (voucher_id);
CREATE INDEX idx_gl_voucher_lines_account ON gl_voucher_lines (account_id);

-- Enforce double-entry accounting integrity and Maker-Checker immutability
CREATE OR REPLACE FUNCTION enforce_gl_voucher_integrity()
RETURNS TRIGGER AS $$
DECLARE
    v_line_debit  NUMERIC(18, 2);
    v_line_credit NUMERIC(18, 2);
    v_line_count  INTEGER;
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.status = 'POSTED' THEN
        RAISE EXCEPTION 'Posted GL voucher % is immutable and cannot be modified', OLD.voucher_no;
    END IF;

    -- Validate balanced double-entry before leaving DRAFT (except REJECTED)
    IF NEW.status IN ('CHECKED', 'APPROVED', 'POSTED') THEN
        IF NEW.total_debit <= 0 OR NEW.total_debit <> NEW.total_credit THEN
            RAISE EXCEPTION 'Accounting integrity violation on voucher %: total_debit (%) must equal total_credit (%) and be > 0',
                NEW.voucher_no, NEW.total_debit, NEW.total_credit;
        END IF;

        SELECT COALESCE(SUM(debit_amount), 0), COALESCE(SUM(credit_amount), 0), COUNT(*)
        INTO v_line_debit, v_line_credit, v_line_count
        FROM gl_voucher_lines
        WHERE voucher_id = NEW.id;

        IF v_line_count > 0 AND (v_line_debit <> v_line_credit OR v_line_debit <> NEW.total_debit) THEN
            RAISE EXCEPTION 'GL voucher % line totals (DR %, CR %) do not match header total (%)',
                NEW.voucher_no, v_line_debit, v_line_credit, NEW.total_debit;
        END IF;
    END IF;

    IF NEW.status = 'POSTED' AND NEW.posted_at IS NULL THEN
        NEW.posted_at := NOW();
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_enforce_balanced_gl_voucher
    BEFORE INSERT OR UPDATE ON gl_vouchers
    FOR EACH ROW
    EXECUTE FUNCTION enforce_gl_voucher_integrity();

CREATE OR REPLACE FUNCTION sync_gl_voucher_line_totals()
RETURNS TRIGGER AS $$
DECLARE
    v_voucher_id UUID;
    v_status     approval_status;
BEGIN
    v_voucher_id := COALESCE(NEW.voucher_id, OLD.voucher_id);

    SELECT status INTO v_status FROM gl_vouchers WHERE id = v_voucher_id;
    IF v_status = 'POSTED' THEN
        RAISE EXCEPTION 'Cannot mutate lines of a POSTED GL voucher';
    END IF;

    UPDATE gl_vouchers
    SET total_debit  = COALESCE((SELECT SUM(debit_amount)  FROM gl_voucher_lines WHERE voucher_id = v_voucher_id), 0),
        total_credit = COALESCE((SELECT SUM(credit_amount) FROM gl_voucher_lines WHERE voucher_id = v_voucher_id), 0),
        updated_at   = NOW()
    WHERE id = v_voucher_id;

    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_sync_gl_voucher_totals
    AFTER INSERT OR UPDATE OR DELETE ON gl_voucher_lines
    FOR EACH ROW
    EXECUTE FUNCTION sync_gl_voucher_line_totals();

CREATE TABLE gl_kpi_snapshots (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    snapshot_date           DATE NOT NULL,
    gl_assets_usd           NUMERIC(18, 2) NOT NULL,
    total_transactions      INTEGER NOT NULL,
    trial_balance_status    VARCHAR(32) NOT NULL DEFAULT 'Balanced',
    net_cash_flow_ytd_usd   NUMERIC(18, 2) NOT NULL,
    reconciliation_pct      NUMERIC(6, 2) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (company_id, snapshot_date)
);

-- =============================================================================
-- 7. MODULE 02: HUMAN CAPITAL / HRM & BANGLADESH RMG LABOUR LAW ENGINE
-- =============================================================================

CREATE TABLE hr_labour_policies (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    policy_code             VARCHAR(32) NOT NULL UNIQUE, -- 'BD_RMG_2023' or 'BD_RMG_2018'
    policy_name             VARCHAR(120) NOT NULL,
    gazette_year            SMALLINT NOT NULL,
    basic_salary_bdt        NUMERIC(12, 2) NOT NULL,
    house_rent_pct          NUMERIC(5, 2) NOT NULL,      -- 50.00% (2023) vs 40.00% (2018)
    house_rent_bdt          NUMERIC(12, 2) NOT NULL,     -- 3350.00 (2023) vs 1640.00 (2018)
    medical_allowance_bdt   NUMERIC(12, 2) NOT NULL,     -- 750.00 (2023) vs 600.00 (2018)
    conveyance_bdt          NUMERIC(12, 2) NOT NULL,     -- 450.00 (2023) vs 350.00 (2018)
    food_allowance_bdt      NUMERIC(12, 2) NOT NULL,     -- 1250.00 (2023) vs 900.00 (2018)
    statutory_min_gross_bdt NUMERIC(12, 2) NOT NULL,     -- 12500.00 (2023)
    ot_divisor_hours        NUMERIC(6, 2) NOT NULL DEFAULT 208.00,
    ot_multiplier           NUMERIC(4, 2) NOT NULL DEFAULT 2.00,
    attendance_bonus_bdt    NUMERIC(12, 2) NOT NULL,     -- 1000.00 (2023) vs 500.00 (2018)
    maternity_leave_days    SMALLINT NOT NULL,           -- 120 (2023) vs 112 (2018)
    maternity_pre_days      SMALLINT NOT NULL,           -- 60 (2023) vs 56 (2018)
    maternity_post_days     SMALLINT NOT NULL,           -- 60 (2023) vs 56 (2018)
    is_default              BOOLEAN NOT NULL DEFAULT FALSE,
    is_active               BOOLEAN NOT NULL DEFAULT TRUE,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE employees (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    employee_code           VARCHAR(40) NOT NULL UNIQUE,
    barcode_uid             VARCHAR(64) UNIQUE,
    biometric_device_id     VARCHAR(32) UNIQUE,
    full_name               VARCHAR(140) NOT NULL,
    designation             VARCHAR(100) NOT NULL,
    department              VARCHAR(80) NOT NULL,
    production_section      VARCHAR(40),
    grade_code              VARCHAR(24) NOT NULL DEFAULT 'G4',
    join_date               DATE NOT NULL,
    gender                  VARCHAR(16),
    date_of_birth           DATE,
    nid_number              VARCHAR(40),
    blood_group             VARCHAR(8),
    phone                   VARCHAR(32),
    email                   VARCHAR(160),
    photo_url               TEXT,
    assigned_shift          VARCHAR(80),
    payment_type            VARCHAR(16) NOT NULL DEFAULT 'CASH'
                            CHECK (payment_type IN ('CASH', 'BANK', 'MFS')),
    bank_account_no         VARCHAR(64),
    wallet_number           VARCHAR(32),
    division                VARCHAR(64),
    district                VARCHAR(64),
    upazila_thana           VARCHAR(80),
    post_office             VARCHAR(80),
    union_ward              VARCHAR(80),
    village                 VARCHAR(120),
    street_address          TEXT,
    emergency_contact_name  VARCHAR(120),
    emergency_relation      VARCHAR(48),
    emergency_phone         VARCHAR(32),
    nominee_name            VARCHAR(120),
    nominee_phone           VARCHAR(32),
    nominee_address         TEXT,
    basic_salary_bdt        NUMERIC(12, 2) NOT NULL CHECK (basic_salary_bdt >= 0),
    house_rent_bdt          NUMERIC(12, 2) NOT NULL DEFAULT 0,
    medical_allowance_bdt   NUMERIC(12, 2) NOT NULL DEFAULT 750.00,
    conveyance_bdt          NUMERIC(12, 2) NOT NULL DEFAULT 450.00,
    food_allowance_bdt      NUMERIC(12, 2) NOT NULL DEFAULT 1250.00,
    gross_salary_bdt        NUMERIC(12, 2) GENERATED ALWAYS AS (
        basic_salary_bdt + house_rent_bdt + medical_allowance_bdt + conveyance_bdt + food_allowance_bdt
    ) STORED,
    employment_status       VARCHAR(24) NOT NULL DEFAULT 'ACTIVE'
                            CHECK (employment_status IN ('ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'RESIGNED', 'TERMINATED')),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_employees_company_section ON employees (company_id, production_section);

CREATE TABLE attendance_logs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    employee_id             UUID NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
    attendance_date         DATE NOT NULL,
    status                  worker_attendance_status NOT NULL DEFAULT 'PRESENT',
    check_in_at             TIMESTAMPTZ,
    check_out_at            TIMESTAMPTZ,
    ot_hours                NUMERIC(5, 2) NOT NULL DEFAULT 0.00 CHECK (ot_hours >= 0 AND ot_hours <= 16),
    scan_source             VARCHAR(24) NOT NULL DEFAULT 'HID_BARCODE'
                            CHECK (scan_source IN ('HID_BARCODE', 'BIOMETRIC', 'MANUAL')),
    remarks                 TEXT,
    UNIQUE (employee_id, attendance_date)
);

CREATE TABLE payroll_runs (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    run_code                VARCHAR(40) NOT NULL UNIQUE,
    payroll_month           CHAR(7) NOT NULL, -- YYYY-MM
    policy_id               UUID NOT NULL REFERENCES hr_labour_policies(id),
    total_employees         INTEGER NOT NULL DEFAULT 0,
    total_gross_bdt         NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    total_ot_bdt            NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    total_bonus_bdt         NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    total_net_payable_bdt   NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    status                  approval_status NOT NULL DEFAULT 'DRAFT',
    maker_id                UUID REFERENCES users(id),
    checker_id              UUID REFERENCES users(id),
    approver_id             UUID REFERENCES users(id),
    posted_at               TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE payroll_items (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payroll_run_id          UUID NOT NULL REFERENCES payroll_runs(id) ON DELETE CASCADE,
    employee_id             UUID NOT NULL REFERENCES employees(id),
    working_days            SMALLINT NOT NULL DEFAULT 26,
    present_days            SMALLINT NOT NULL DEFAULT 26,
    absent_days             SMALLINT NOT NULL DEFAULT 0,
    ot_hours                NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    basic_bdt               NUMERIC(12, 2) NOT NULL,
    house_rent_bdt          NUMERIC(12, 2) NOT NULL,
    medical_bdt             NUMERIC(12, 2) NOT NULL,
    conveyance_bdt          NUMERIC(12, 2) NOT NULL,
    food_bdt                NUMERIC(12, 2) NOT NULL,
    gross_bdt               NUMERIC(12, 2) NOT NULL,
    ot_pay_bdt              NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    attendance_bonus_bdt    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    deductions_bdt          NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_payable_bdt         NUMERIC(12, 2) NOT NULL,
    UNIQUE (payroll_run_id, employee_id)
);

CREATE TABLE hr_issued_forms (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    reference_no            VARCHAR(48) NOT NULL UNIQUE,
    employee_id             UUID NOT NULL REFERENCES employees(id),
    form_type               hr_form_type NOT NULL,
    subject                 VARCHAR(200) NOT NULL,
    body_content            TEXT NOT NULL,
    effective_date          DATE NOT NULL,
    status                  approval_status NOT NULL DEFAULT 'DRAFT',
    issued_by               UUID REFERENCES users(id),
    approved_by             UUID REFERENCES users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 8. MODULE 03: LIVE PRODUCTION & FLOOR BOARD (9 SECTIONS + WORKER HOURLY)
-- =============================================================================

CREATE TABLE production_sections (
    section_code        VARCHAR(32) PRIMARY KEY,
    section_name        VARCHAR(80) NOT NULL,
    uom                 VARCHAR(12) NOT NULL CHECK (uom IN ('kg', 'pcs')),
    sort_order          SMALLINT NOT NULL UNIQUE,
    default_smv         NUMERIC(6, 2) NOT NULL DEFAULT 12.00,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE production_styles (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    style_code          VARCHAR(64) NOT NULL UNIQUE,
    style_name          VARCHAR(140) NOT NULL,
    buyer_name          VARCHAR(120) NOT NULL,
    season              VARCHAR(40),
    smv                 NUMERIC(6, 2) NOT NULL CHECK (smv > 0),
    hourly_target       INTEGER NOT NULL CHECK (hourly_target > 0),
    order_qty           INTEGER NOT NULL CHECK (order_qty > 0),
    fob_price_usd       NUMERIC(10, 2) NOT NULL CHECK (fob_price_usd >= 0),
    status              VARCHAR(24) NOT NULL DEFAULT 'IN_PRODUCTION'
                        CHECK (status IN ('SAMPLING', 'IN_PRODUCTION', 'COMPLETED', 'SHIPPED')),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE production_hourly_logs (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    production_date     DATE NOT NULL,
    section_code        VARCHAR(32) NOT NULL REFERENCES production_sections(section_code),
    line_no             VARCHAR(32) NOT NULL,
    worker_id           UUID REFERENCES employees(id),
    worker_name         VARCHAR(120) NOT NULL,
    style_id            UUID NOT NULL REFERENCES production_styles(id),
    attendance_status   worker_attendance_status NOT NULL DEFAULT 'PRESENT',
    downtime_reason     VARCHAR(120),
    smv                 NUMERIC(6, 2) NOT NULL CHECK (smv > 0),
    hourly_target       INTEGER NOT NULL CHECK (hourly_target > 0),
    h1                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h1 >= 0),
    h2                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h2 >= 0),
    h3                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h3 >= 0),
    h4                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h4 >= 0),
    h5                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h5 >= 0),
    h6                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h6 >= 0),
    h7                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h7 >= 0),
    h8                  NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (h8 >= 0),
    total_output        NUMERIC(12, 2) GENERATED ALWAYS AS (
        h1 + h2 + h3 + h4 + h5 + h6 + h7 + h8
    ) STORED,
    efficiency_pct      NUMERIC(6, 2) NOT NULL DEFAULT 0.00,
    alert_level         efficiency_alert_level NOT NULL DEFAULT 'RED',
    reported_by         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_prod_hourly_lookup
    ON production_hourly_logs (company_id, production_date, section_code, style_id);

CREATE OR REPLACE FUNCTION compute_production_efficiency()
RETURNS TRIGGER AS $$
DECLARE
    v_total_output  NUMERIC(12, 2);
    v_shift_target  NUMERIC(12, 2);
BEGIN
    v_total_output := NEW.h1 + NEW.h2 + NEW.h3 + NEW.h4 + NEW.h5 + NEW.h6 + NEW.h7 + NEW.h8;
    v_shift_target := GREATEST(NEW.hourly_target * 8.0, 1.0);

    IF NEW.attendance_status IN ('ABSENT', 'LEAVE') THEN
        NEW.efficiency_pct := 0.00;
        NEW.alert_level := 'AMBER';
    ELSE
        NEW.efficiency_pct := ROUND((v_total_output / v_shift_target) * 100.0, 2);
        IF NEW.efficiency_pct >= 90.00 THEN
            NEW.alert_level := 'GREEN';
        ELSIF NEW.efficiency_pct >= 75.00 THEN
            NEW.alert_level := 'AMBER';
        ELSE
            NEW.alert_level := 'RED';
        END IF;
    END IF;

    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_compute_production_efficiency
    BEFORE INSERT OR UPDATE ON production_hourly_logs
    FOR EACH ROW
    EXECUTE FUNCTION compute_production_efficiency();

-- =============================================================================
-- 9. CORE OPERATIONAL DOMAIN TABLES (NBR, TREASURY, COMMERCIAL, LC, SECURITY, ETP, SCM, WMS)
-- =============================================================================

CREATE TABLE nbr_tax_mushak_records (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    challan_no          VARCHAR(64) NOT NULL UNIQUE,
    form_type           mushak_form_type NOT NULL,
    tax_period          CHAR(7) NOT NULL, -- YYYY-MM
    counterparty_name   VARCHAR(160) NOT NULL,
    counterparty_bin    VARCHAR(64),
    taxable_amount_bdt  NUMERIC(18, 2) NOT NULL CHECK (taxable_amount_bdt >= 0),
    vat_tax_amount_bdt  NUMERIC(18, 2) NOT NULL CHECK (vat_tax_amount_bdt >= 0),
    filing_date         DATE NOT NULL,
    status              approval_status NOT NULL DEFAULT 'DRAFT',
    maker_id            UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE treasury_instruments (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    instrument_no       VARCHAR(64) NOT NULL UNIQUE,
    instrument_type     treasury_instrument_type NOT NULL,
    bank_name           VARCHAR(120) NOT NULL,
    branch_name         VARCHAR(120),
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    principal_amount    NUMERIC(18, 2) NOT NULL CHECK (principal_amount >= 0),
    interest_rate_pct   NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    issue_date          DATE NOT NULL,
    maturity_date       DATE,
    status              approval_status NOT NULL DEFAULT 'DRAFT',
    maker_id            UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE commercial_orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    po_number           VARCHAR(64) NOT NULL UNIQUE,
    buyer_name          VARCHAR(140) NOT NULL,
    style_id            UUID REFERENCES production_styles(id),
    order_qty           INTEGER NOT NULL CHECK (order_qty > 0),
    fob_unit_usd        NUMERIC(10, 2) NOT NULL CHECK (fob_unit_usd >= 0),
    total_value_usd     NUMERIC(18, 2) GENERATED ALWAYS AS (order_qty * fob_unit_usd) STORED,
    shipment_date       DATE NOT NULL,
    tna_status          VARCHAR(32) NOT NULL DEFAULT 'ON_TRACK'
                        CHECK (tna_status IN ('ON_TRACK', 'AT_RISK', 'DELAYED', 'SHIPPED')),
    approval_status     approval_status NOT NULL DEFAULT 'DRAFT',
    merchandiser_id     UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE lc_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    lc_number           VARCHAR(64) NOT NULL UNIQUE,
    doc_type            lc_doc_type NOT NULL,
    parent_lc_id        UUID REFERENCES lc_documents(id),
    issuing_bank        VARCHAR(140) NOT NULL,
    beneficiary_name    VARCHAR(160) NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    amount_usd          NUMERIC(18, 2) NOT NULL CHECK (amount_usd > 0),
    issue_date          DATE NOT NULL,
    expiry_date         DATE NOT NULL,
    port_of_loading     VARCHAR(100),
    port_of_discharge   VARCHAR(100),
    status              approval_status NOT NULL DEFAULT 'DRAFT',
    maker_id            UUID REFERENCES users(id),
    checker_id          UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE security_gate_passes (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    pass_no             VARCHAR(48) NOT NULL UNIQUE,
    pass_type           gate_pass_type NOT NULL,
    barcode_uid         VARCHAR(64) UNIQUE,
    holder_name         VARCHAR(140) NOT NULL,
    vehicle_reg_no      VARCHAR(48),
    purpose_or_items    TEXT NOT NULL,
    gate_in_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    gate_out_at         TIMESTAMPTZ,
    expected_return_at  TIMESTAMPTZ,
    shift_name          VARCHAR(24) NOT NULL DEFAULT 'DAY_SHIFT',
    status              VARCHAR(24) NOT NULL DEFAULT 'OPEN'
                        CHECK (status IN ('OPEN', 'CHECKED_OUT', 'RETURNED', 'OVERDUE')),
    created_by          UUID REFERENCES users(id)
);

CREATE TABLE maintenance_utility_etp (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    log_code            VARCHAR(48) NOT NULL UNIQUE,
    category            VARCHAR(40) NOT NULL
                        CHECK (category IN ('BREAKDOWN', 'PM_SCHEDULE', 'BOILER_STEAM', 'GENERATOR_POWER', 'WTP_ETP')),
    asset_name          VARCHAR(140) NOT NULL,
    etp_ph              NUMERIC(4, 2),
    etp_cod_mg_l        NUMERIC(8, 2),
    etp_bod_mg_l        NUMERIC(8, 2),
    reading_notes       TEXT,
    severity            VARCHAR(16) NOT NULL DEFAULT 'NORMAL'
                        CHECK (severity IN ('NORMAL', 'WARNING', 'CRITICAL')),
    status              VARCHAR(24) NOT NULL DEFAULT 'OPEN'
                        CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'COMPLIANT')),
    logged_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    logged_by           UUID REFERENCES users(id)
);

CREATE TABLE procurement_documents (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    doc_no              VARCHAR(48) NOT NULL UNIQUE,
    doc_type            VARCHAR(16) NOT NULL CHECK (doc_type IN ('PR', 'RFQ', 'PO', 'GRN')),
    vendor_name         VARCHAR(160) NOT NULL,
    item_summary        TEXT NOT NULL,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    total_amount_usd    NUMERIC(18, 2) NOT NULL CHECK (total_amount_usd >= 0),
    doc_date            DATE NOT NULL,
    status              approval_status NOT NULL DEFAULT 'DRAFT',
    maker_id            UUID REFERENCES users(id),
    checker_id          UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory_items (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    sku_code            VARCHAR(64) NOT NULL UNIQUE,
    barcode_uid         VARCHAR(64) UNIQUE,
    item_name           VARCHAR(160) NOT NULL,
    category            VARCHAR(80) NOT NULL,
    warehouse_site      VARCHAR(80) NOT NULL,
    bin_location        VARCHAR(40) NOT NULL,
    uom                 VARCHAR(16) NOT NULL,
    valuation_method    VARCHAR(16) NOT NULL DEFAULT 'FIFO' CHECK (valuation_method IN ('FIFO', 'WEIGHTED_AVG')),
    qty_on_hand         NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (qty_on_hand >= 0),
    reorder_level       NUMERIC(14, 2) NOT NULL DEFAULT 0,
    unit_cost_usd       NUMERIC(12, 4) NOT NULL DEFAULT 0 CHECK (unit_cost_usd >= 0),
    total_value_usd     NUMERIC(18, 2) GENERATED ALWAYS AS (ROUND(qty_on_hand * unit_cost_usd, 2)) STORED,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE inventory_movements (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    item_id             UUID NOT NULL REFERENCES inventory_items(id) ON DELETE CASCADE,
    movement_type       VARCHAR(24) NOT NULL
                        CHECK (movement_type IN ('GRN_IN', 'ISSUE_OUT', 'TRANSFER', 'CYCLE_COUNT', 'RMA_RETURN')),
    quantity_delta      NUMERIC(14, 2) NOT NULL,
    reference_no        VARCHAR(64),
    scanned_barcode     VARCHAR(64),
    created_by          UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- =============================================================================
-- 10. UNIFIED STUDIO RECORDS FOR ALL 34 ERP MODULES
-- =============================================================================

CREATE TABLE module_records (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    module_key          VARCHAR(64) NOT NULL REFERENCES erp_modules(module_key),
    submodule_key       VARCHAR(80) NOT NULL,
    record_code         VARCHAR(64) NOT NULL UNIQUE,
    title               VARCHAR(200) NOT NULL,
    category            VARCHAR(80) NOT NULL,
    record_type         VARCHAR(64) NOT NULL,
    status              VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
    approval_status     approval_status NOT NULL DEFAULT 'DRAFT',
    amount_usd          NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    currency_code       CHAR(3) NOT NULL DEFAULT 'USD',
    record_date         DATE NOT NULL DEFAULT CURRENT_DATE,
    owner_name          VARCHAR(120),
    metadata            JSONB NOT NULL DEFAULT '{}'::jsonb,
    maker_id            UUID REFERENCES users(id),
    checker_id          UUID REFERENCES users(id),
    approver_id         UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_module_records_filter
    ON module_records (company_id, module_key, submodule_key, approval_status, record_date DESC);

-- =============================================================================
-- 11. REPORTING & CONSOLIDATION VIEWS
-- =============================================================================

CREATE OR REPLACE VIEW v_gl_voucher_summary AS
SELECT
    v.id,
    v.voucher_no,
    v.voucher_type,
    v.voucher_date,
    v.fiscal_period,
    c.code AS company_code,
    c.name AS company_name,
    v.category,
    v.narration,
    v.currency_code,
    v.fx_rate,
    v.total_debit,
    v.total_credit,
    (v.total_debit - v.total_credit) AS balance_diff,
    v.status,
    v.is_intercompany,
    (SELECT COUNT(*) FROM gl_voucher_lines l WHERE l.voucher_id = v.id) AS line_count,
    (SELECT COUNT(*) FROM attachments a WHERE a.module_key = 'financial-management' AND a.record_id = v.voucher_no) AS attachment_count,
    v.created_at
FROM gl_vouchers v
JOIN companies c ON c.id = v.company_id;

CREATE OR REPLACE VIEW v_consolidated_trial_balance AS
SELECT
    c.code AS company_code,
    c.name AS company_name,
    coa.account_code,
    coa.account_name,
    coa.account_type,
    coa.is_intercompany,
    COALESCE(SUM(l.debit_amount), 0.00) AS total_debit_usd,
    COALESCE(SUM(l.credit_amount), 0.00) AS total_credit_usd,
    COALESCE(SUM(l.debit_amount - l.credit_amount), 0.00) AS net_balance_usd
FROM chart_of_accounts coa
JOIN companies c ON c.id = coa.company_id
LEFT JOIN gl_voucher_lines l ON l.account_id = coa.id
LEFT JOIN gl_vouchers v ON v.id = l.voucher_id AND v.status = 'POSTED'
GROUP BY c.code, c.name, coa.account_code, coa.account_name, coa.account_type, coa.is_intercompany;

CREATE OR REPLACE VIEW v_production_section_summary AS
SELECT
    p.production_date,
    c.code AS company_code,
    ps.section_code,
    ps.section_name,
    ps.uom,
    COUNT(p.id) AS worker_rows,
    SUM(p.total_output) AS total_section_output,
    SUM(p.hourly_target * 8) AS total_shift_target,
    ROUND(AVG(p.efficiency_pct), 2) AS avg_efficiency_pct,
    COUNT(*) FILTER (WHERE p.alert_level = 'GREEN') AS green_count,
    COUNT(*) FILTER (WHERE p.alert_level = 'AMBER') AS amber_count,
    COUNT(*) FILTER (WHERE p.alert_level = 'RED') AS red_count
FROM production_hourly_logs p
JOIN production_sections ps ON ps.section_code = p.section_code
JOIN companies c ON c.id = p.company_id
GROUP BY p.production_date, c.code, ps.section_code, ps.section_name, ps.uom;

-- =============================================================================
-- 12. DUAL-MODE SELLING (PARENT-CHILD PRODUCTS, WH-BULK/SR-RETAIL, DEALERS)
-- =============================================================================

CREATE TABLE products (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    style_code          VARCHAR(64) NOT NULL UNIQUE,
    name                VARCHAR(160) NOT NULL,
    category            VARCHAR(80) NOT NULL DEFAULT 'Apparel',
    base_uom            VARCHAR(12) NOT NULL DEFAULT 'PCS',
    mrp                 NUMERIC(12, 2) NOT NULL CHECK (mrp >= 0),
    wholesale_price     NUMERIC(12, 2) NOT NULL CHECK (wholesale_price >= 0),
    dealer_price        NUMERIC(12, 2) NOT NULL CHECK (dealer_price >= 0),
    pack_ratio          JSONB NOT NULL DEFAULT '{"S":2,"M":4,"L":4,"XL":2}'::jsonb,
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_variants (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id          UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    sku                 VARCHAR(64) NOT NULL UNIQUE,
    barcode             VARCHAR(64) NOT NULL UNIQUE,
    size                VARCHAR(16) NOT NULL,
    color               VARCHAR(48) NOT NULL,
    stock_by_location   JSONB NOT NULL DEFAULT '{"WH-BULK":0,"SR-RETAIL":0}'::jsonb,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (product_id, size, color)
);

CREATE INDEX idx_product_variants_barcode ON product_variants (barcode);

CREATE TABLE dealers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    dealer_code         VARCHAR(40) NOT NULL UNIQUE,
    dealer_name         VARCHAR(160) NOT NULL,
    tier                VARCHAR(24) NOT NULL DEFAULT 'DEALER' CHECK (tier IN ('WHOLESALE', 'DEALER')),
    credit_limit_usd    NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (credit_limit_usd >= 0),
    current_balance_usd NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (current_balance_usd >= 0),
    is_active           BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE stock_transfers (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id          UUID NOT NULL REFERENCES companies(id),
    challan_no          VARCHAR(48) NOT NULL UNIQUE,
    variant_id          UUID NOT NULL REFERENCES product_variants(id),
    from_location       VARCHAR(24) NOT NULL CHECK (from_location IN ('WH-BULK', 'SR-RETAIL')),
    to_location         VARCHAR(24) NOT NULL CHECK (to_location IN ('WH-BULK', 'SR-RETAIL')),
    qty_pcs             INTEGER NOT NULL CHECK (qty_pcs > 0),
    remarks             TEXT,
    transferred_by      UUID REFERENCES users(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CHECK (from_location <> to_location)
);

CREATE TABLE dual_sales_orders (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_id              UUID NOT NULL REFERENCES companies(id),
    order_no                VARCHAR(48) NOT NULL UNIQUE,
    mushak_form             VARCHAR(16) NOT NULL DEFAULT 'MUSHAK_6_3'
                            CHECK (mushak_form IN ('MUSHAK_6_3', 'MUSHAK_6_7')),
    sales_channel           VARCHAR(24) NOT NULL CHECK (sales_channel IN ('RETAIL_POS', 'WHOLESALE', 'DEALERSHIP')),
    source_location         VARCHAR(24) NOT NULL CHECK (source_location IN ('SR-RETAIL', 'WH-BULK')),
    dealer_id               UUID REFERENCES dealers(id),
    customer_name           VARCHAR(160) NOT NULL,
    payment_method          VARCHAR(16) NOT NULL DEFAULT 'CASH'
                            CHECK (payment_method IN ('CASH', 'CARD', 'MFS', 'BANK')),
    total_pcs               INTEGER NOT NULL CHECK (total_pcs > 0),
    subtotal_bdt            NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (subtotal_bdt >= 0),
    vat_bdt                 NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (vat_bdt >= 0),
    grand_total_bdt         NUMERIC(18, 2) NOT NULL DEFAULT 0 CHECK (grand_total_bdt >= 0),
    total_amount_usd        NUMERIC(18, 2) NOT NULL CHECK (total_amount_usd >= 0),
    gl_voucher_no           VARCHAR(48),
    return_credit_note_no   VARCHAR(48),
    line_items              JSONB NOT NULL DEFAULT '[]'::jsonb,
    status                  approval_status NOT NULL DEFAULT 'POSTED',
    created_by              UUID REFERENCES users(id),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
