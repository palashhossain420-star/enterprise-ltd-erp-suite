---
trigger: always_on
---

# ENTERPRISE LTD. ERP — Global Invariants

- **Language:** All UI text, labels, buttons, forms, tables, API responses, database identifiers, and code comments MUST be in **English only**. Zero non-English text inside the app.
- **Design System:** macOS Light glassmorphic UI (`#f5f7fa` background, `#1d1d1f` primary text, Tailwind CSS, Inter font, `rounded-2xl` cards, macOS traffic light window dots, mobile-first touch-scrolling tables).
- **No Native Dialogs:** Never use `alert()`, `confirm()`, or `prompt()`. Use custom modals and toast notifications (`showToast()`).
- **Accounting Integrity:** Every GL voucher must enforce `total_debit === total_credit` before moving out of `DRAFT`.
- **Audit & Security:** Enforce RBAC and Maker-Checker (`DRAFT -> CHECKED -> APPROVED -> POSTED`) on all financial, procurement, LC, and HR actions. Every mutation must write an immutable record to `audit_logs`.
- **Verification:** Always verify zero console errors, responsive mobile layout (360px–414px), and passing tests before declaring a task complete.
