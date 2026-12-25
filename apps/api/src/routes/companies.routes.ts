import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import { fxRateUpdateSchema } from '../validators/schemas';

export const companiesRouter = Router();

companiesRouter.get('/', requireAuth, (_req, res) => {
  res.json({
    companies: db.companies,
    fx_rate_usd_bdt: db.fxUsdBdt,
  });
});

companiesRouter.get('/fx-rates', requireAuth, (_req, res) => {
  res.json({
    base_currency: 'USD',
    quote_currency: 'BDT',
    rate: db.fxUsdBdt,
    updated_at: new Date().toISOString(),
  });
});

companiesRouter.patch(
  '/fx-rates',
  requireAuth,
  requirePermission('financial-management', 'can_edit'),
  (req, res, next) => {
    try {
      const parsed = fxRateUpdateSchema.parse(req.body);
      const oldRate = db.fxUsdBdt;
      db.fxUsdBdt = parsed.rate;

      writeAuditLog({
        req,
        moduleKey: 'financial-management',
        entityType: 'FX_RATE',
        entityId: 'USD_BDT',
        action: 'FX_RATE_UPDATED',
        oldData: { rate: oldRate },
        newData: { rate: db.fxUsdBdt },
      });

      res.json({
        base_currency: 'USD',
        quote_currency: 'BDT',
        rate: db.fxUsdBdt,
      });
    } catch (err) {
      next(err);
    }
  }
);

companiesRouter.get(
  '/consolidation',
  requireAuth,
  requirePermission('financial-management', 'can_view'),
  (_req, res) => {
    const intercompanyVouchers = db.glVouchers.filter((v) => v.is_intercompany);
    const eliminatedTotalUsd = intercompanyVouchers.reduce((sum, v) => sum + v.total_debit, 0);

    const byCompany = db.companies
      .filter((c) => !c.is_group_parent)
      .map((c) => {
        const vouchers = db.glVouchers.filter((v) => v.company_id === c.id);
        const totalDebit = vouchers.reduce((s, v) => s + v.total_debit, 0);
        const totalCredit = vouchers.reduce((s, v) => s + v.total_credit, 0);
        return {
          company_id: c.id,
          company_code: c.code,
          company_name: c.name,
          voucher_count: vouchers.length,
          total_debit_usd: totalDebit,
          total_credit_usd: totalCredit,
          balanced: totalDebit === totalCredit,
        };
      });

    res.json({
      fx_rate_usd_bdt: db.fxUsdBdt,
      eliminated_intercompany_usd: eliminatedTotalUsd,
      intercompany_vouchers: intercompanyVouchers.map((v) => ({
        voucher_no: v.voucher_no,
        company_code: v.company_code,
        amount_usd: v.total_debit,
        status: v.status,
      })),
      entities: byCompany,
    });
  }
);
