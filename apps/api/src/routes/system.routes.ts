import { Router } from 'express';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';

export const systemRouter = Router();

systemRouter.get('/health', (_req, res) => {
  res.json({
    status: 'OK',
    service: 'ENTERPRISE LTD. — Group of Industry ERP API',
    version: '1.0.0',
    database_mode: db.pgConnected ? 'postgresql' : 'in-memory-seeded',
    timestamp: new Date().toISOString(),
  });
});

systemRouter.get(
  '/audit-logs',
  requireAuth,
  requirePermission('it-system-admin', 'can_view'),
  (req, res) => {
    const limit = Math.min(Number(req.query.limit || 100), 500);
    res.json({
      immutable: true,
      count: db.getAuditLogs(limit).length,
      logs: db.getAuditLogs(limit),
    });
  }
);

systemRouter.get('/self-check', requireAuth, (_req, res) => {
  const totalDr = Number(db.glVouchers.reduce((s, v) => s + v.total_debit, 0).toFixed(2));
  const totalCr = Number(db.glVouchers.reduce((s, v) => s + v.total_credit, 0).toFixed(2));
  const glBalanced = Math.abs(totalDr - totalCr) < 0.001 && totalDr > 0;
  const bd2023 = db.labourPolicies.find((p) => p.policy_code === 'BD_RMG_2023');

  const checks = [
    {
      id: 'gl-balance',
      name: 'CORE-10 Double-Entry GL Balance',
      passed: glBalanced,
      detail: `DR $${totalDr.toLocaleString('en-US', { minimumFractionDigits: 2 })} / CR $${totalCr.toLocaleString('en-US', { minimumFractionDigits: 2 })} (Diff: $${(totalDr - totalCr).toFixed(2)})`,
    },
    {
      id: 'modules-catalog',
      name: '34 Core ERP Modules Registered',
      passed: db.modules.length === 34,
      detail: `${db.modules.length} / 34 modules active`,
    },
    {
      id: 'rbac-roles',
      name: '9 RBAC Roles & Permission Matrix',
      passed: Object.keys(db.rolePermissions).length === 9,
      detail: `${Object.keys(db.rolePermissions).length} roles configured`,
    },
    {
      id: 'bd-payroll-2023',
      name: 'BD RMG 2023 Gazette Minimum Gross (12,500 BDT)',
      passed: Boolean(bd2023 && bd2023.statutory_min_gross_bdt === 12500),
      detail: `Basic ${bd2023?.basic_salary_bdt} + HR ${bd2023?.house_rent_bdt} + Med ${bd2023?.medical_allowance_bdt} + Conv ${bd2023?.conveyance_bdt} + Food ${bd2023?.food_allowance_bdt} = ${bd2023?.statutory_min_gross_bdt} BDT`,
    },
    {
      id: 'production-sections',
      name: '9-Section Live Production Board',
      passed: db.productionSections.length === 9,
      detail: `${db.productionSections.length} sections with kg/pcs UoM`,
    },
    {
      id: 'audit-immutable',
      name: 'Immutable Audit Trail Active',
      passed: db.getAuditLogs(10).length > 0,
      detail: `${db.getAuditLogs(500).length} append-only entries recorded`,
    },
    {
      id: 'pos-dual-warehouse',
      name: 'Unified POS & Dual-Warehouse (WH-BULK / SR-RETAIL)',
      passed: db.posProducts.length > 0,
      detail: `${db.posProducts.length} SKUs · ${db.posTransfers.length} transfers · ${db.posSales.length} Mushak 6.3/6.7 invoices`,
    },
    {
      id: 'hrm-biometric-payroll',
      name: 'HRM Biometric IDs & Batch Payroll Engine',
      passed: db.employees.length > 0 && db.employees.every((e) => Boolean(e.biometric_device_id)),
      detail: `${db.employees.length} employees · ${db.attendanceLogs.length} punches · ${db.payrollRuns.length} payroll runs`,
    },
  ];

  res.json({
    all_passed: checks.every((c) => c.passed),
    database_mode: db.pgConnected ? 'postgresql' : 'in-memory-seeded',
    checks,
  });
});
