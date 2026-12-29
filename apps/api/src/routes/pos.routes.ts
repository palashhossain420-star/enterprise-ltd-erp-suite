import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import { PosSaleItem } from '../types/erp';
import {
  createPosReturnSchema,
  createPosSaleSchema,
  createPosTransferSchema,
} from '../validators/schemas';

export const posRouter = Router();

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';
const round2 = (n: number): number => Math.round((n + Number.EPSILON) * 100) / 100;

posRouter.get('/products', requireAuth, requirePermission('sales-crm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const products =
    companyId === ALL_GROUP_ID
      ? db.posProducts
      : db.posProducts.filter((p) => p.company_id === companyId);
  res.json({ products });
});

posRouter.get('/transfers', requireAuth, requirePermission('inventory-warehouse', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const transfers =
    companyId === ALL_GROUP_ID
      ? db.posTransfers
      : db.posTransfers.filter((t) => t.company_id === companyId);
  res.json({ transfers });
});

posRouter.post('/transfers', requireAuth, requirePermission('inventory-warehouse', 'can_create'), (req, res, next) => {
  try {
    const parsed = createPosTransferSchema.parse(req.body);
    if (parsed.from_warehouse === parsed.to_warehouse) {
      res.status(422).json({
        error: 'Unprocessable Entity',
        message: 'Source and destination warehouses must be different.',
      });
      return;
    }

    const sku = db.posProducts.find((p) => p.id === parsed.sku_id || p.sku_code === parsed.sku_id);
    if (!sku) {
      res.status(404).json({ error: 'Not Found', message: 'Product SKU not found.' });
      return;
    }

    const oldStock = { wh_bulk_qty: sku.wh_bulk_qty, sr_retail_qty: sku.sr_retail_qty };
    const available = parsed.from_warehouse === 'WH-BULK' ? sku.wh_bulk_qty : sku.sr_retail_qty;
    if (parsed.quantity > available) {
      res.status(422).json({
        error: 'Unprocessable Entity',
        message: `Insufficient stock in ${parsed.from_warehouse} for ${sku.sku_code}: requested ${parsed.quantity}, available ${available}.`,
      });
      return;
    }

    if (parsed.from_warehouse === 'WH-BULK') {
      sku.wh_bulk_qty -= parsed.quantity;
      sku.sr_retail_qty += parsed.quantity;
    } else {
      sku.sr_retail_qty -= parsed.quantity;
      sku.wh_bulk_qty += parsed.quantity;
    }

    const transfer = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      transfer_no: `TRF-2026-${String(db.posTransfers.length + 1).padStart(4, '0')}`,
      sku_id: sku.id,
      sku_code: sku.sku_code,
      product_name: sku.product_name,
      from_warehouse: parsed.from_warehouse,
      to_warehouse: parsed.to_warehouse,
      quantity: parsed.quantity,
      transferred_by: req.user!.userId,
      created_at: new Date().toISOString(),
    };

    db.posTransfers.unshift(transfer);

    writeAuditLog({
      req,
      companyId: transfer.company_id,
      moduleKey: 'inventory-warehouse',
      entityType: 'STOCK_TRANSFER',
      entityId: transfer.transfer_no,
      action: 'STOCK_TRANSFERRED',
      oldData: oldStock,
      newData: { wh_bulk_qty: sku.wh_bulk_qty, sr_retail_qty: sku.sr_retail_qty, transfer },
    });

    res.status(201).json({ transfer, sku });
  } catch (err) {
    next(err);
  }
});

posRouter.get('/sales', requireAuth, requirePermission('sales-crm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const sales =
    companyId === ALL_GROUP_ID
      ? db.posSales
      : db.posSales.filter((s) => s.company_id === companyId);
  res.json({ sales });
});

posRouter.post('/sales', requireAuth, requirePermission('sales-crm', 'can_create'), (req, res, next) => {
  try {
    const parsed = createPosSaleSchema.parse(req.body);
    const warehouseSource = parsed.sale_mode === 'WHOLESALE' ? 'WH-BULK' : 'SR-RETAIL';

    // Validate stock availability across all items before mutating
    const resolvedItems: PosSaleItem[] = [];
    let subtotalBdt = 0;
    let vatBdt = 0;

    for (const item of parsed.items) {
      const sku = db.posProducts.find(
        (p) => p.id === item.sku_id || p.sku_code === item.sku_id || p.barcode_uid === item.sku_id
      );
      if (!sku) {
        res.status(404).json({ error: 'Not Found', message: `SKU ${item.sku_id} not found.` });
        return;
      }
      const available = warehouseSource === 'WH-BULK' ? sku.wh_bulk_qty : sku.sr_retail_qty;
      if (item.quantity > available) {
        res.status(422).json({
          error: 'Unprocessable Entity',
          message: `Insufficient stock in ${warehouseSource} for ${sku.sku_code}: requested ${item.quantity}, available ${available}.`,
        });
        return;
      }
      const unitPrice = parsed.sale_mode === 'WHOLESALE' ? sku.wholesale_price_bdt : sku.retail_price_bdt;
      const lineTotal = round2(unitPrice * item.quantity);
      const lineVat = round2((lineTotal * sku.vat_rate_pct) / 100);
      subtotalBdt += lineTotal;
      vatBdt += lineVat;
      resolvedItems.push({
        sku_id: sku.id,
        sku_code: sku.sku_code,
        product_name: sku.product_name,
        quantity: item.quantity,
        unit_price_bdt: unitPrice,
        line_total_bdt: lineTotal,
      });
    }

    // Deduct stock atomically
    for (const item of resolvedItems) {
      const sku = db.posProducts.find((p) => p.id === item.sku_id)!;
      if (warehouseSource === 'WH-BULK') {
        sku.wh_bulk_qty -= item.quantity;
      } else {
        sku.sr_retail_qty -= item.quantity;
      }
    }

    subtotalBdt = round2(subtotalBdt);
    vatBdt = round2(vatBdt);
    const grandTotalBdt = round2(subtotalBdt + vatBdt);
    const invoiceNo = `${parsed.sale_mode === 'WHOLESALE' ? 'WS' : 'POS'}-M63-${String(db.posSales.length + 1).padStart(4, '0')}`;

    // Auto-post balanced double-entry GL Revenue + VAT voucher
    const grandUsd = round2(grandTotalBdt / db.fxUsdBdt);
    const assetAcct = db.coa.find((a) => a.account_type === 'ASSET') || db.coa[0];
    const revAcct = db.coa.find((a) => a.account_type === 'REVENUE') || db.coa[0];
    const voucherNo = `RV-POS-${String(db.glVouchers.length + 1).padStart(4, '0')}`;
    const glVoucher = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      voucher_no: voucherNo,
      voucher_type: 'RV' as const,
      voucher_date: new Date().toISOString().slice(0, 10),
      fiscal_period: new Date().toISOString().slice(0, 7),
      currency_code: 'USD' as const,
      fx_rate: db.fxUsdBdt,
      category: `POS ${parsed.sale_mode} Sales (Mushak 6.3)`,
      narration: `Auto-posted POS ${parsed.sale_mode} invoice ${invoiceNo} (${parsed.customer_name} · BDT ${grandTotalBdt.toFixed(2)})`,
      is_intercompany: false,
      status: 'POSTED' as const,
      total_debit: grandUsd,
      total_credit: grandUsd,
      created_by: req.user!.userId,
      checked_by: req.user!.userId,
      approved_by: req.user!.userId,
      posted_by: req.user!.userId,
      posted_at: new Date().toISOString(),
      lines: [
        {
          id: crypto.randomUUID(),
          line_no: 1,
          account_id: assetAcct.id,
          account_code: assetAcct.account_code,
          account_name: assetAcct.account_name,
          cost_center: 'CC-POS-01',
          description: `POS ${parsed.payment_method} Receipt (${invoiceNo})`,
          debit_amount: grandUsd,
          credit_amount: 0,
          partner_company_id: null,
        },
        {
          id: crypto.randomUUID(),
          line_no: 2,
          account_id: revAcct.id,
          account_code: revAcct.account_code,
          account_name: revAcct.account_name,
          cost_center: 'CC-POS-01',
          description: `Sales Revenue + Mushak 6.3 Output VAT (${invoiceNo})`,
          debit_amount: 0,
          credit_amount: grandUsd,
          partner_company_id: null,
        },
      ],
    };
    db.glVouchers.unshift(glVoucher);

    const sale = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      invoice_no: invoiceNo,
      mushak_form: 'MUSHAK_6_3' as const,
      sale_mode: parsed.sale_mode,
      warehouse_source: warehouseSource as 'SR-RETAIL' | 'WH-BULK',
      customer_name: parsed.customer_name,
      customer_phone: parsed.customer_phone ?? null,
      payment_method: parsed.payment_method,
      subtotal_bdt: subtotalBdt,
      vat_bdt: vatBdt,
      grand_total_bdt: grandTotalBdt,
      status: 'COMPLETED' as const,
      gl_voucher_no: voucherNo,
      return_credit_note_no: null,
      items: resolvedItems,
      created_by: req.user!.userId,
      created_at: new Date().toISOString(),
    };

    db.posSales.unshift(sale);

    writeAuditLog({
      req,
      companyId: sale.company_id,
      moduleKey: 'sales-crm',
      entityType: 'POS_SALE',
      entityId: sale.invoice_no,
      action: 'POS_SALE_COMPLETED',
      newData: sale,
    });

    res.status(201).json({ sale, gl_voucher: glVoucher });
  } catch (err) {
    next(err);
  }
});

posRouter.post('/sales/:id/return', requireAuth, requirePermission('sales-crm', 'can_edit'), (req, res, next) => {
  try {
    const parsed = createPosReturnSchema.parse(req.body || {});
    const sale = db.posSales.find((s) => s.id === req.params.id || s.invoice_no === req.params.id);
    if (!sale) {
      res.status(404).json({ error: 'Not Found', message: 'POS sale invoice not found.' });
      return;
    }
    if (sale.status === 'RETURNED') {
      res.status(422).json({
        error: 'Unprocessable Entity',
        message: `Invoice ${sale.invoice_no} has already been returned under ${sale.return_credit_note_no}.`,
      });
      return;
    }

    // Restore stock to originating warehouse
    for (const item of sale.items) {
      const sku = db.posProducts.find((p) => p.id === item.sku_id);
      if (sku) {
        if (sale.warehouse_source === 'WH-BULK') sku.wh_bulk_qty += item.quantity;
        else sku.sr_retail_qty += item.quantity;
      }
    }

    const creditNoteNo = `CN-M67-${String(db.posSales.filter((s) => s.status === 'RETURNED').length + 1).padStart(4, '0')}`;
    const oldStatus = sale.status;
    sale.status = 'RETURNED';
    sale.mushak_form = 'MUSHAK_6_7';
    sale.return_credit_note_no = creditNoteNo;

    // Auto-post balanced GL reversal voucher
    const grandUsd = round2(sale.grand_total_bdt / db.fxUsdBdt);
    const assetAcct = db.coa.find((a) => a.account_type === 'ASSET') || db.coa[0];
    const revAcct = db.coa.find((a) => a.account_type === 'REVENUE') || db.coa[0];
    const reversalVoucherNo = `JV-RET-${String(db.glVouchers.length + 1).padStart(4, '0')}`;
    const reversalVoucher = {
      id: crypto.randomUUID(),
      company_id: sale.company_id,
      voucher_no: reversalVoucherNo,
      voucher_type: 'JV' as const,
      voucher_date: new Date().toISOString().slice(0, 10),
      fiscal_period: new Date().toISOString().slice(0, 7),
      currency_code: 'USD' as const,
      fx_rate: db.fxUsdBdt,
      category: 'POS Return (Mushak 6.7 Credit Note)',
      narration: `Mushak 6.7 Credit Note ${creditNoteNo} reversing ${sale.invoice_no} — ${parsed.reason}`,
      is_intercompany: false,
      status: 'POSTED' as const,
      total_debit: grandUsd,
      total_credit: grandUsd,
      created_by: req.user!.userId,
      checked_by: req.user!.userId,
      approved_by: req.user!.userId,
      posted_by: req.user!.userId,
      posted_at: new Date().toISOString(),
      lines: [
        {
          id: crypto.randomUUID(),
          line_no: 1,
          account_id: revAcct.id,
          account_code: revAcct.account_code,
          account_name: revAcct.account_name,
          cost_center: 'CC-POS-01',
          description: `Sales Return Reversal (${creditNoteNo})`,
          debit_amount: grandUsd,
          credit_amount: 0,
          partner_company_id: null,
        },
        {
          id: crypto.randomUUID(),
          line_no: 2,
          account_id: assetAcct.id,
          account_code: assetAcct.account_code,
          account_name: assetAcct.account_name,
          cost_center: 'CC-POS-01',
          description: `Customer Refund (${creditNoteNo})`,
          debit_amount: 0,
          credit_amount: grandUsd,
          partner_company_id: null,
        },
      ],
    };
    db.glVouchers.unshift(reversalVoucher);

    writeAuditLog({
      req,
      companyId: sale.company_id,
      moduleKey: 'sales-crm',
      entityType: 'POS_RETURN',
      entityId: creditNoteNo,
      action: 'POS_SALE_RETURNED_MUSHAK_6_7',
      oldData: { status: oldStatus, invoice_no: sale.invoice_no },
      newData: { status: sale.status, return_credit_note_no: creditNoteNo, reason: parsed.reason },
    });

    res.json({ sale, credit_note_no: creditNoteNo, reversal_voucher: reversalVoucher });
  } catch (err) {
    next(err);
  }
});
