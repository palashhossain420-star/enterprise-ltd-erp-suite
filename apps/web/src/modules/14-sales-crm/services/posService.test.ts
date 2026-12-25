import { describe, expect, it } from 'bun:test';
import {
  appendMushak67Adjustment,
  backCalculateVatInclusive,
  createPosSaleRecord,
  getGlTotals,
  INITIAL_POS_CUSTOMERS,
  INITIAL_POS_SALES,
  validateBin13,
} from './posService';

describe('Unified POS (Retail & Wholesale) — Financial, BIN & Mushak 6.3/6.7 Integrity', () => {
  it('back-calculates VAT-inclusive MRP accurately', () => {
    const res = backCalculateVatInclusive(107.5, 0.075);
    expect(res.taxable).toBe(100);
    expect(res.vat).toBe(7.5);
    expect(res.gross).toBe(107.5);
  });

  it('validates 13-digit NBR BIN strictly', () => {
    expect(validateBin13('0019283746501')).toBe(true);
    expect(validateBin13('12345')).toBe(false);
    expect(validateBin13('001928374650A')).toBe(false);
  });

  it('posts strictly balanced CORE-10 GL (Debit === Credit, Diff = 0.00) on split payment checkout', () => {
    const sale = createPosSaleRecord({
      mode: 'WHOLESALE',
      cart: [
        {
          id: 'c1',
          variantId: 'v1',
          sku: 'FF-POLO-009-NAV-M',
          barcode: '894120001003',
          styleCode: 'FF-POLO-009',
          description: 'Signature Pique Knit Polo',
          variantLabel: 'Navy / M',
          qty: 12,
          unitPrice: 10.8,
          discount: 0,
          vatRate: 0.075,
          vatInclusive: false,
          sourceLocation: 'WH-BULK',
        },
      ],
      customer: INITIAL_POS_CUSTOMERS[1],
      payments: {
        cashPaid: 50,
        cardPaid: 39.32,
        cardTxId: 'TX-9001',
        mfsPaid: 20,
        mfsProvider: 'bKash',
        mfsTrxId: 'BKH-123',
        storeCreditPaid: 0,
        onAccountCredit: 30,
      },
      orderDiscount: 0,
      branch: 'Dhaka Central Hub',
      cashier: 'Tanvir Ahmed',
      nextSequence: 11405,
    });

    const totals = getGlTotals(sale.glLines);
    expect(totals.isBalanced).toBe(true);
    expect(totals.diff).toBe(0);
    expect(totals.totalDebit).toBe(totals.totalCredit);
  });

  it('never mutates original Mushak 6.3 totals when issuing a Mushak 6.7 Credit Note', () => {
    const original = INITIAL_POS_SALES[0];
    const updated = appendMushak67Adjustment(original, {
      lineId: original.lines[0].id,
      type: 'MUSHAK_6_7',
      qty: 1,
      reason: 'Damaged collar seam',
      approver: 'Plant Head',
    });

    // Original Mushak 6.3 totals must remain strictly immutable
    expect(updated.mushak63No).toBe(original.mushak63No);
    expect(updated.netPayable).toBe(original.netPayable);
    expect(updated.vatAmount).toBe(original.vatAmount);
    expect(updated.adjustments.length).toBe(original.adjustments.length + 1);
    expect(updated.auditLogs.length).toBe(original.auditLogs.length + 1);

    // Reversal GL must keep Debit === Credit
    const totals = getGlTotals(updated.glLines);
    expect(totals.isBalanced).toBe(true);
    expect(totals.diff).toBe(0);
  });
});
