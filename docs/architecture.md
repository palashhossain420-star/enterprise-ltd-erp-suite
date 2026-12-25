# ENTERPRISE LTD. — Group of Industry ERP Suite Architecture

## 1. System Overview

The **ENTERPRISE LTD. ERP Suite** is a multi-company industrial ERP platform engineered for diversified conglomerates operating across **Textiles & RMG**, **Steel & Heavy Industries**, and **Port Logistics & Freight**.

```mermaid
flowchart LR
    Client["macOS Light Web UI (React + Vite + Tailwind + HID Scanner)"] --> Nginx["Nginx Reverse Proxy (:8080)"]
    Nginx --> Web["Web Container (:5173)"]
    Nginx --> API["REST API (Node.js + Express + TS + Zod :4000)"]
    API --> Auth["JWT Auth + RBAC Guard + Maker-Checker"]
    Auth --> Services["Domain Engines (GL, BD Payroll, Production, Consolidation)"]
    Services --> Audit["Immutable Audit Logger"]
    Services --> PG[("PostgreSQL 16 (Multi-Company + Triggers)")]
    Audit --> PG
    Services --> Files["Attachment Storage & Print Studio"]
```

## 2. Multi-Company & Consolidation Model

| Company Code | Entity Name | Sector | Role |
| :--- | :--- | :--- | :--- |
| `ALL_GROUP` | All Group Consolidated | Conglomerate Holding | Consolidated P&L, Balance Sheet & Elimination View |
| `ENT-TEX` | Enterprise Textiles Ltd. | Textiles & Apparel (RMG) | 9-Section Garments Production, BD 2023 Payroll, BTB LC |
| `ENT-STL` | Enterprise Steel & Heavy Ind. | Steel, Smelting & Heavy Mfg | Induction Furnace, Billet Yield, IIoT/SCADA, CapEx |
| `ENT-LOG` | Enterprise Logistics & Port | Port Logistics & Freight | Container Dispatch, C&F Customs, Fleet & Gate Control |

Inter-company transfers (e.g., `TV-2026-04210` / `IC-2026-0041`) are tagged via `is_intercompany = TRUE` and `partner_company_id` on `gl_voucher_lines` and reconciled through `intercompany_transactions` for automated group elimination.

## 3. RBAC Matrix (9 Roles x 5 Granular Permissions)

Every route validates JWT identity, active sister-concern context, and module-level flags (`can_view`, `can_create`, `can_edit`, `can_approve`, `can_delete`):

| Role Code | Primary Domain Scope | View | Create | Edit | Approve | Delete |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| `SUPER_ADMIN` | All 34 Modules & IAM | All | All | All | All | All |
| `GROUP_CFO` | Finance, NBR Tax, Treasury, LC, Governance, CapEx | All | Finance/Tax/LC | Finance/Tax/LC | Finance/HR/Proc | No |
| `PLANT_HEAD` | Production, MES, ETP, Heavy Plants, IIoT, HSE | All | Ops/Plant | Ops/Plant | Ops/Plant | No |
| `HR_MANAGER` | HRM, BD 2023 Payroll, Welfare, HR Forms, HSE | Scoped | Scoped | Scoped | HR/Welfare | No |
| `MERCHANDISER` | Commercial PO, FOB, TNA, LC, Sales, R&D | Scoped | Scoped | Scoped | No | No |
| `STOREKEEPER` | Inventory/WMS, Procurement, Gate Pass, Fleet | Scoped | Scoped | Scoped | No | No |
| `QC_INSPECTOR` | Shop Floor QC, Assay Lab, R&D, ETP | Scoped | Scoped | Scoped | No | No |
| `LINE_SUPERVISOR` | Live 9-Section Hourly Board & Breakdown Logs | Scoped | Scoped | Hourly Grid | No | No |
| `AUDITOR` | All 34 Modules, Trial Balance, Immutable Audit Logs | All | No | No | No | No |

## 4. Accounting Integrity & Maker-Checker Pipeline

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> CHECKED: Checker Review (Requires DR == CR and DR > 0)
    CHECKED --> APPROVED: Approver Sign-Off
    APPROVED --> POSTED: Final Ledger Posting (Immutable)
    DRAFT --> REJECTED: Reject with Reason
    CHECKED --> REJECTED: Reject with Reason
    APPROVED --> REJECTED: Reject with Reason
```

- **Database Trigger Enforcement:** `trg_enforce_balanced_gl_voucher` blocks any transition out of `DRAFT` if `total_debit <> total_credit` or `total_debit <= 0`, and blocks any `UPDATE` on `POSTED` vouchers.
- **Immutable Audit Trail:** `trg_audit_logs_immutable` raises an exception on any `UPDATE` or `DELETE` against `audit_logs`.
- **Seeded CORE-10 Verification Baseline:** 8 balanced vouchers (`JV-2026-11402`, `PV-2026-09841`, `JV-2026-11401`, `TV-2026-04210`, `JV-2026-11400`, `PV-2026-09839`, `JV-2026-11399`, `JV-2026-11398`) totaling **$1,120,850.00 DR / $1,120,850.00 CR (Diff: $0.00)**.

## 5. Planned REST API Surface (`/api/v1`)

| Domain | Base Path | Key Endpoints |
| :--- | :--- | :--- |
| Auth & IAM | `/api/v1/auth` | `POST /login`, `GET /me`, `GET /roles`, `GET /permissions` |
| Companies & FX | `/api/v1/companies` | `GET /`, `GET /fx-rates`, `PATCH /fx-rates`, `GET /consolidation` |
| CORE-10 GL | `/api/v1/gl` | `GET /kpis`, `GET /coa`, `GET/POST /vouchers`, `PATCH /vouchers/:id/transition` |
| HRM & BD Payroll | `/api/v1/hrm` | `GET/POST /employees`, `GET /policies`, `POST /payroll/calculate`, `GET/POST /hr-forms` |
| Live Production | `/api/v1/production` | `GET /sections`, `GET /styles`, `GET/POST/PATCH /hourly-logs` |
| Studio Modules (1–34) | `/api/v1/modules` | `GET /`, `GET/POST/PATCH/DELETE /:moduleKey/records`, `POST /:moduleKey/bulk` |
| Attachments & Print | `/api/v1/attachments` | `GET /`, `POST /upload`, `DELETE /:id`, `GET /print-profiles` |
| Audit & Self-Check | `/api/v1/system` | `GET /audit-logs`, `GET /self-check` |

## 6. Local & Docker Deployment Guide

```bash
cd erp-suite
cp .env.example .env
docker compose up -d --build
```

- **Gateway (Nginx):** `http://localhost:8080`
- **API Healthcheck:** `http://localhost:4000/api/v1/health`
- **PostgreSQL 16:** `localhost:5432` (auto-initialized with `01-schema.sql` and `02-seed.sql`)
