# ENTERPRISE LTD. — Group of Industry ERP Suite

Production-ready multi-company industrial ERP monorepo covering **34 Core Modules** (167 sub-modules) across Textiles/RMG, Steel & Heavy Industry, and Logistics & Port operations.

## Key Capabilities
- **Multi-Company & Consolidation:** Sister Concern Switcher (`All Group Consolidated`, `Enterprise Textiles Ltd.`, `Enterprise Steel & Heavy Ind.`, `Enterprise Logistics & Port`), USD/BDT configurable FX, and inter-company elimination.
- **CORE-10 General Ledger:** Strict double-entry integrity (`total_debit === total_credit && total_debit > 0`) enforced in both API validators and PostgreSQL triggers, seeded with 8 balanced vouchers totaling **$1,120,850.00 DR / $1,120,850.00 CR (Diff: $0.00)** and Maker-Checker pipeline (`DRAFT -> CHECKED -> APPROVED -> POSTED`).
- **Bangladesh RMG Labour Law & Payroll Engine (2023 Gazette Default):** Statutory `12,500 BDT` minimum gross breakdown vs 2018 legacy benchmark, Employee Directory & Enrollment with USB HID badge support, and English-only A4 printable HR Forms Studio.
- **9-Section Live Production & Worker Hourly Board:** Spinning/Knitting/Dyeing (`kg`) and Cutting/Printing/Embroidery/Sewing/Finishing/Worker Hourly (`pcs`) with 8-hour (`H1–H8`) inline editable grid and SMV `GREEN`/`AMBER`/`RED` efficiency alerts.
- **Specialized Industrial Studios:** NBR Taxation & Mushak (`6.3`, `6.6 VDS`, `9.1`, `TDS/AIT`), Commercial FOB Costing & TNA Calendar, DoE ETP (`pH/COD/BOD`) Compliance Monitor, Import/Export Master LC -> 70% BTB LC Utilization Control, Print Studio (`CR80`, `A4`, `Legal`, `80mm Thermal`, `50x25mm Barcode`), Central Attachments, Immutable Audit Trail, and System Self-Check.

## Quick Start

### 1. Instant Browser Preview (Zero Setup)
Open `preview/enterprise-erp-suite.html` directly in Google Chrome.

### 2. Full Docker Stack (PostgreSQL 16 + API + React Web + Nginx)
```bash
cp .env.example .env
docker compose up -d --build
```
- **Web Gateway (Nginx):** `http://localhost:8080`
- **REST API:** `http://localhost:4000/api/v1/health`
- **Demo Credentials:** `admin@enterprise-ltd.com` / `Enterprise@2026`
