import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import {
  computeVoucherTotals,
  validateGlLines,
  validateGlVoucherForTransition,
} from '../services/glEngine';
import { GlVoucher } from '../types/erp';
import {
  bulkActionSchema,
  createGlVoucherSchema,
  transitionStatusSchema,
} from '../validators/schemas';

export const glRouter = Router();

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';

glRouter.get('/kpis', requireAuth, requirePermission('financial-management', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const kpi = db.glKpis.find((k) => k.company_id === companyId) || db.glKpis[0];

  const scopedVouchers =
    companyId === ALL_GROUP_ID
      ? db.glVouchers
      : db.glVouchers.filter((v) => v.company_id === companyId);

  const totalDebit = scopedVouchers.reduce((s, v) => s + v.total_debit, 0);
  const totalCredit = scopedVouchers.reduce((s, v) => s + v.total_credit, 0);

  res.json({
    ...kpi,
    voucher_count: scopedVouchers.length,
    total_debit_usd: Number(totalDebit.toFixed(2)),
    total_credit_usd: Number(totalCredit.toFixed(2)),
    balance_diff_usd: Number((totalDebit - totalCredit).toFixed(2)),
    fx_rate_usd_bdt: db.fxUsdBdt,
  });
});

glRouter.get('/coa', requireAuth, requirePermission('financial-management', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const accounts =
    companyId === ALL_GROUP_ID
      ? db.coa
      : db.coa.filter((a) => a.company_id === companyId);
  res.json({ accounts });
});

glRouter.get('/vouchers', requireAuth, requirePermission('financial-management', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const status = req.query.status ? String(req.query.status) : '';
  const type = req.query.type ? String(req.query.type) : '';
  const category = req.query.category ? String(req.query.category) : '';
  const search = req.query.search ? String(req.query.search).toLowerCase() : '';

  let list =
    companyId === ALL_GROUP_ID
      ? [...db.glVouchers]
      : db.glVouchers.filter((v) => v.company_id === companyId);

  if (status && status !== 'ALL') list = list.filter((v) => v.status === status);
  if (type && type !== 'ALL') list = list.filter((v) => v.voucher_type === type);
  if (category && category !== 'ALL') list = list.filter((v) => v.category === category);
  if (search) {
    list = list.filter(
      (v) =>
        v.voucher_no.toLowerCase().includes(search) ||
        v.narration.toLowerCase().includes(search) ||
        v.company_name.toLowerCase().includes(search)
    );
  }

  const totalDebit = Number(list.reduce((s, v) => s + v.total_debit, 0).toFixed(2));
  const totalCredit = Number(list.reduce((s, v) => s + v.total_credit, 0).toFixed(2));
  const diff = Number((totalDebit - totalCredit).toFixed(2));

  const enriched = list.map((v) => ({
    ...v,
    attachment_count: db.attachments.filter(
      (a) => a.module_key === 'financial-management' && a.record_id === v.voucher_no
    ).length,
  }));

  res.json({
    vouchers: enriched,
    summary: {
      count: enriched.length,
      total_debit_usd: totalDebit,
      total_credit_usd: totalCredit,
      diff_usd: diff,
      is_balanced: Math.abs(diff) < 0.001,
    },
  });
});

glRouter.post('/vouchers', requireAuth, requirePermission('financial-management', 'can_create'), (req, res, next) => {
  try {
    const parsed = createGlVoucherSchema.parse(req.body);
    const lineError = validateGlLines(parsed.lines);
    if (lineError) {
      res.status(400).json({ error: 'Accounting Validation Error', message: lineError });
      return;
    }

    const company = db.getCompanyById(parsed.company_id);
    if (!company || company.is_group_parent) {
      res.status(400).json({
        error: 'Invalid Company',
        message: 'GL vouchers must be posted to a specific sister concern entity.',
      });
      return;
    }

    const id = crypto.randomUUID();
    const voucherNo =
      parsed.voucher_no ||
      `${parsed.voucher_type}-2026-${Math.floor(11410 + Math.random() * 8500)}`;

    if (db.glVouchers.some((v) => v.voucher_no === voucherNo)) {
      res.status(409).json({
        error: 'Duplicate Voucher',
        message: `Voucher number ${voucherNo} already exists.`,
      });
      return;
    }

    const lines = parsed.lines.map((line, index) => {
      const account = db.coa.find((a) => a.id === line.account_id);
      return {
        id: crypto.randomUUID(),
        voucher_id: id,
        line_no: index + 1,
        account_id: line.account_id,
        account_code: account?.account_code || '9999',
        account_name: account?.account_name || 'Unmapped Account',
        cost_center: line.cost_center,
        description: line.description,
        debit_amount: line.debit_amount,
        credit_amount: line.credit_amount,
        partner_company_id: line.partner_company_id ?? null,
      };
    });

    const totals = computeVoucherTotals(lines);
    const now = new Date().toISOString();

    const voucher: GlVoucher = {
      id,
      company_id: company.id,
      company_code: company.code,
      company_name: company.name,
      voucher_no: voucherNo,
      voucher_type: parsed.voucher_type,
      voucher_date: parsed.voucher_date,
      fiscal_period: parsed.fiscal_period || parsed.voucher_date.slice(0, 7),
      currency_code: parsed.currency_code,
      fx_rate: parsed.fx_rate || db.fxUsdBdt,
      category: parsed.category,
      narration: parsed.narration,
      total_debit: totals.totalDebit,
      total_credit: totals.totalCredit,
      status: 'DRAFT',
      is_intercompany: parsed.is_intercompany,
      maker_id: req.user!.userId,
      checker_id: null,
      approver_id: null,
      checked_at: null,
      approved_at: null,
      posted_at: null,
      rejection_reason: null,
      lines,
      created_at: now,
      updated_at: now,
    };

    db.glVouchers.unshift(voucher);

    writeAuditLog({
      req,
      companyId: company.id,
      moduleKey: 'financial-management',
      entityType: 'GL_VOUCHER',
      entityId: voucher.voucher_no,
      action: 'VOUCHER_CREATED_DRAFT',
      newData: {
        voucher_no: voucher.voucher_no,
        total_debit: voucher.total_debit,
        total_credit: voucher.total_credit,
        status: voucher.status,
      },
    });

    res.status(201).json({ voucher });
  } catch (err) {
    next(err);
  }
});

glRouter.patch(
  '/vouchers/:id/transition',
  requireAuth,
  requirePermission('financial-management', 'can_approve'),
  (req, res, next) => {
    try {
      const parsed = transitionStatusSchema.parse(req.body);
      const voucher = db.glVouchers.find(
        (v) => v.id === req.params.id || v.voucher_no === req.params.id
      );

      if (!voucher) {
        res.status(404).json({ error: 'Not Found', message: 'GL voucher not found.' });
        return;
      }

      const check = validateGlVoucherForTransition(voucher, parsed.next_status);
      if (!check.valid) {
        res.status(422).json({
          error: 'Accounting Integrity Violation',
          message: check.error,
          totals: {
            total_debit: check.totalDebit,
            total_credit: check.totalCredit,
            diff: check.diff,
          },
        });
        return;
      }

      const oldSnapshot = { status: voucher.status, updated_at: voucher.updated_at };
      const now = new Date().toISOString();
      voucher.status = parsed.next_status;
      voucher.updated_at = now;

      if (parsed.next_status === 'CHECKED') {
        voucher.checker_id = req.user!.userId;
        voucher.checked_at = now;
      } else if (parsed.next_status === 'APPROVED') {
        voucher.approver_id = req.user!.userId;
        voucher.approved_at = now;
      } else if (parsed.next_status === 'POSTED') {
        voucher.approver_id = voucher.approver_id || req.user!.userId;
        voucher.posted_at = now;
      } else if (parsed.next_status === 'REJECTED') {
        voucher.rejection_reason = parsed.rejection_reason || 'Rejected during Maker-Checker review';
      }

      writeAuditLog({
        req,
        companyId: voucher.company_id,
        moduleKey: 'financial-management',
        entityType: 'GL_VOUCHER',
        entityId: voucher.voucher_no,
        action: `VOUCHER_TRANSITION_${parsed.next_status}`,
        oldData: oldSnapshot,
        newData: {
          status: voucher.status,
          total_debit: voucher.total_debit,
          total_credit: voucher.total_credit,
        },
      });

      res.json({ voucher });
    } catch (err) {
      next(err);
    }
  }
);

glRouter.post(
  '/vouchers/bulk',
  requireAuth,
  requirePermission('financial-management', 'can_approve'),
  (req, res, next) => {
    try {
      const parsed = bulkActionSchema.parse(req.body);
      const updated: string[] = [];
      const skipped: Array<{ id: string; reason: string }> = [];

      for (const id of parsed.ids) {
        const voucher = db.glVouchers.find((v) => v.id === id || v.voucher_no === id);
        if (!voucher) {
          skipped.push({ id, reason: 'Voucher not found.' });
          continue;
        }
        if (parsed.action === 'DELETE') {
          if (voucher.status === 'POSTED') {
            skipped.push({ id: voucher.voucher_no, reason: 'Posted vouchers cannot be deleted.' });
            continue;
          }
          db.glVouchers = db.glVouchers.filter((v) => v.id !== voucher.id);
          updated.push(voucher.voucher_no);
        } else if (parsed.action === 'APPROVE') {
          const nextStatus = voucher.status === 'DRAFT' ? 'CHECKED' : 'APPROVED';
          const check = validateGlVoucherForTransition(voucher, nextStatus);
          if (!check.valid) {
            skipped.push({ id: voucher.voucher_no, reason: check.error || 'Transition rejected.' });
            continue;
          }
          voucher.status = nextStatus;
          voucher.updated_at = new Date().toISOString();
          updated.push(voucher.voucher_no);
        } else if (parsed.action === 'PENDING') {
          if (voucher.status === 'POSTED') {
            skipped.push({ id: voucher.voucher_no, reason: 'Posted vouchers are immutable.' });
            continue;
          }
          voucher.status = 'DRAFT';
          voucher.updated_at = new Date().toISOString();
          updated.push(voucher.voucher_no);
        }
      }

      writeAuditLog({
        req,
        moduleKey: 'financial-management',
        entityType: 'GL_VOUCHER_BULK',
        entityId: updated.join(',') || 'NONE',
        action: `BULK_${parsed.action}`,
        newData: { updated, skipped },
      });

      res.json({ updated, skipped });
    } catch (err) {
      next(err);
    }
  }
);
