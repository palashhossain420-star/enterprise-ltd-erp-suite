# AGENTS.md — ENTERPRISE LTD. Group of Industry ERP Suite

## Mission
Build and maintain the production-ready **ENTERPRISE LTD. — Group of Industry ERP Suite**, a multi-company industrial ERP covering 34 core modules across Textiles/RMG, Steel & Heavy Industry, and Logistics & Port operations.

## Mandatory Invariants
Follow `.agents/rules/erp-invariants.md` on every change:
1. **English-only application:** All UI copy, labels, buttons, forms, tables, API payloads, database identifiers, and comments must be strictly in English.
2. **macOS Light Glassmorphic Design System:** `#f5f7fa` canvas, `#1d1d1f` primary text, Inter font, Tailwind CSS, `rounded-2xl` glass cards, macOS traffic light window dots, mobile-first responsive tables with touch scrolling and `>=16px` mobile inputs.
3. **Zero Native Browser Dialogs:** Never call `alert()`, `confirm()`, or `prompt()`. Always use custom modals and `showToast()`.
4. **Double-Entry GL Integrity:** Enforce `total_debit === total_credit` and `total_debit > 0` before any GL voucher transitions out of `DRAFT` (enforced in both API validators/services and PostgreSQL triggers).
5. **RBAC & Maker-Checker Pipeline:** Enforce module-level RBAC (`can_view`, `can_create`, `can_edit`, `can_approve`, `can_delete`) across the 9 defined roles and Maker-Checker state machine (`DRAFT -> CHECKED -> APPROVED -> POSTED | REJECTED`).
6. **Immutable Audit Trail:** Every state-changing API mutation must record `user_id`, `ip_address`, `action`, `old_data`, `new_data`, and `created_at` in `audit_logs` (protected against `UPDATE`/`DELETE` at the database level).

## Monorepo Layout
- `erp-suite/apps/web`: React + Vite + TypeScript + Tailwind CSS frontend
- `erp-suite/apps/api`: Node.js + Express + TypeScript + Zod REST API
- `erp-suite/database`: PostgreSQL `schema.sql` and `seed.sql`
- `erp-suite/docs`: Architecture diagrams, API specs, RBAC matrix, and deployment guide
- `erp-suite/docker-compose.yml`: PostgreSQL 16 + API + Web + Nginx reverse proxy

## Phased Execution Protocol
- **Phase 1:** Folder structure, `database/schema.sql`, `database/seed.sql`, `docs/architecture.md`, `docker-compose.yml`
- **Phase 2:** `/apps/api` (JWT auth, RBAC middleware, immutable audit logger, GL balanced engine, Zod validators, core CRUD routes)
- **Phase 3:** `/apps/web` shell, macOS Light design system, Global Search, Sister Concern Switcher, 34-module drill-down navigation
- **Phase 4:** Priority workspaces (CORE-10 GL, BD RMG 2023 Payroll & English HR Forms Studio, 9-section Live Production & Worker Hourly Board, Print Studio, Central Attachments)
- **Phase 5:** Wire all remaining 34 studio modules with full CRUD, CSV export, USB HID barcode listener, and System Self-Check dashboard
- **Phase 6:** TypeScript build, API test suite, responsive layout verification (360px–414px & desktop), zero console errors
