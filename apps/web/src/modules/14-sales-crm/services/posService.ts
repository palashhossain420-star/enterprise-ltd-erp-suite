import {
  DEFAULT_WHOLESALE_RATIO,
  GlPostingLine,
  MushakAdjustmentNote,
  PosCartLine,
  PosCustomer,
  PosMode,
  PosProductStyle,
  PosSaleRecord,
  PosVariant,
  ShiftZSummary,
  SizeCode,
  SplitPaymentBreakdown,
  STANDARD_SIZES,
  StockLedgerEntry,
} from '../types/pos.types';

export const round2 = (val: number): number => Math.round((val + Number.EPSILON) * 100) / 100;

/**
 * Validate 13-digit Bangladesh NBR Business Identification Number (BIN).
 */
export function validateBin13(bin: string): boolean {
  return /^\d{13}$/.test(bin.trim());
}

/**
 * Back-calculate VAT from a VAT-inclusive MRP gross amount.
 * Example: MRP = 107.50 at 7.5% VAT => Taxable = 100.00, VAT = 7.50.
 */
export function backCalculateVatInclusive(grossInclusive: number, vatRate = 0.075) {
  const safeGross = Math.max(0, grossInclusive);
  const taxable = round2(safeGross / (1 + vatRate));
  const vat = round2(safeGross - taxable);
  return { taxable, vat, gross: round2(safeGross) };
}

/**
 * Forward-calculate VAT for VAT-exclusive Wholesale / Dealership pricing.
 */
export function calculateVatExclusive(netTaxable: number, vatRate = 0.075) {
  const safeNet = Math.max(0, netTaxable);
  const vat = round2(safeNet * vatRate);
  return { taxable: round2(safeNet), vat, gross: round2(safeNet + vat) };
}

/**
 * Build strictly balanced CORE-10 Double-Entry GL Journal lines (Total DR === Total CR, Diff = 0.00).
 */
export function buildBalancedGlJournal(params: {
  payments: SplitPaymentBreakdown;
  netPayable: number;
  vatAmount: number;
  totalDiscount: number;
  grossBeforeDiscount: number;
}): GlPostingLine[] {
  const lines: GlPostingLine[] = [];
  const { payments, netPayable, vatAmount } = params;
  const revenueCredit = round2(netPayable - vatAmount);

  if (payments.cashPaid > 0) {
    lines.push({
      accountCode: '1010-CASH',
      accountName: 'POS Cash-in-Hand (Showroom Drawer)',
      debit: round2(payments.cashPaid),
      credit: 0,
    });
  }
  if (payments.cardPaid > 0) {
    lines.push({
      accountCode: '1025-BANK',
      accountName: 'Merchant Card Settlement Clearing (Bank)',
      debit: round2(payments.cardPaid),
      credit: 0,
    });
  }
  if (payments.mfsPaid > 0) {
    lines.push({
      accountCode: '1030-MFS',
      accountName: `MFS Clearing Account (${payments.mfsProvider})`,
      debit: round2(payments.mfsPaid),
      credit: 0,
    });
  }
  if (payments.storeCreditPaid > 0) {
    lines.push({
      accountCode: '2150-STCR',
      accountName: 'Customer Store Credit Liability Redeemed',
      debit: round2(payments.storeCreditPaid),
      credit: 0,
    });
  }
  if (payments.onAccountCredit > 0) {
    lines.push({
      accountCode: '1210-AR',
      accountName: 'Accounts Receivable — Wholesale & Dealer Ledger',
      debit: round2(payments.onAccountCredit),
      credit: 0,
    });
  }

  // Ensure exact penny reconciliation if rounding caused a 0.01 delta
  const totalDebit = round2(lines.reduce((s, l) => s + l.debit, 0));
  const targetCredit = round2(revenueCredit + vatAmount);
  const adjustedRevenue = round2(revenueCredit + (totalDebit - targetCredit));

  lines.push({
    accountCode: '4010-REV',
    accountName: 'Operating Sales Revenue (POS & Wholesale)',
    debit: 0,
    credit: Math.max(0, adjustedRevenue),
  });

  if (vatAmount > 0) {
    lines.push({
      accountCode: '2210-VAT',
      accountName: 'Output VAT Payable — NBR Mushak 6.3',
      debit: 0,
      credit: round2(vatAmount),
    });
  }

  return lines;
}

export function getGlTotals(glLines: GlPostingLine[]) {
  const totalDebit = round2(glLines.reduce((s, l) => s + l.debit, 0));
  const totalCredit = round2(glLines.reduce((s, l) => s + l.credit, 0));
  const diff = round2(totalDebit - totalCredit);
  return { totalDebit, totalCredit, diff, isBalanced: Math.abs(diff) < 0.005 && totalDebit > 0 };
}

/**
 * Immutable Mushak 6.7 Credit Note / Exchange helper.
 * Never mutates or deletes the original Mushak 6.3 invoice totals; appends adjustment + balanced reversal GL + audit log.
 */
export function appendMushak67Adjustment(
  sale: PosSaleRecord,
  input: {
    lineId: string;
    type: 'MUSHAK_6_7' | 'EXCHANGE';
    qty: number;
    reason: string;
    approver: string;
  }
): PosSaleRecord {
  const targetLine = sale.lines.find((l) => l.id === input.lineId);
  if (!targetLine) return sale;

  const availableQty = targetLine.soldQty - targetLine.returnQty - targetLine.exchangeQty;
  const safeQty = Math.min(Math.max(1, input.qty), availableQty);
  if (safeQty <= 0) return sale;

  const unitNet = targetLine.soldQty > 0 ? round2(targetLine.netAmount / targetLine.soldQty) : targetLine.unitPrice;
  const adjustmentAmount = round2(unitNet * safeQty);
  const vatPortion = round2(adjustmentAmount - adjustmentAmount / 1.075);
  const revPortion = round2(adjustmentAmount - vatPortion);

  const seq = sale.adjustments.length + 412;
  const noteNo =
    input.type === 'MUSHAK_6_7'
      ? `M67-2026-0${seq}`
      : `EX-2026-0${seq}`;
  const voucherRef = `JV-ADJ-2026-${seq}`;
  const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);

  const newNote: MushakAdjustmentNote = {
    id: `adj-${Date.now()}`,
    noteNo,
    type: input.type,
    issuedAt: nowStr,
    itemCode: targetLine.itemCode,
    variant: targetLine.variant,
    qty: safeQty,
    amount: adjustmentAmount,
    reason: input.reason.trim() || 'Size / quality adjustment per customer request',
    approvedBy: input.approver,
    voucherRef,
  };

  const updatedLines = sale.lines.map((l) => {
    if (l.id !== targetLine.id) return l;
    const nextReturn = input.type === 'MUSHAK_6_7' ? l.returnQty + safeQty : l.returnQty;
    const nextExchange = input.type === 'EXCHANGE' ? l.exchangeQty + safeQty : l.exchangeQty;
    const nextStatus =
      nextReturn + nextExchange >= l.soldQty
        ? input.type === 'EXCHANGE'
          ? 'EXCHANGED'
          : 'RETURNED'
        : input.type === 'EXCHANGE'
          ? 'EXCHANGED'
          : 'PARTIAL_RETURN';
    return {
      ...l,
      returnQty: nextReturn,
      exchangeQty: nextExchange,
      status: nextStatus as typeof l.status,
    };
  });

  // Append balanced reversal GL posting (only for Mushak 6.7 credit note; Exchange is net-zero memo + inventory swap)
  const extraGl: GlPostingLine[] =
    input.type === 'MUSHAK_6_7'
      ? [
          {
            accountCode: '4020-RET',
            accountName: `Sales Return & Allowance (${noteNo})`,
            debit: revPortion,
            credit: 0,
          },
          {
            accountCode: '2210-VAT',
            accountName: `Output VAT Adjustment — Mushak 6.7 (${noteNo})`,
            debit: vatPortion,
            credit: 0,
          },
          {
            accountCode: '2150-STCR',
            accountName: `Customer Credit Note / Store Credit (${noteNo})`,
            debit: 0,
            credit: adjustmentAmount,
          },
        ]
      : [];

  return {
    ...sale,
    status: input.type === 'EXCHANGE' ? 'EXCHANGED' : 'PARTIAL_RETURN',
    lines: updatedLines,
    adjustments: [...sale.adjustments, newNote],
    glLines: [...sale.glLines, ...extraGl],
    timeline: [
      ...sale.timeline,
      {
        id: `tl-${Date.now()}`,
        timestamp: nowStr,
        stage: input.type === 'MUSHAK_6_7' ? `Mushak 6.7 Issued (${noteNo})` : `Exchange Issued (${noteNo})`,
        actor: input.approver,
        detail: `${safeQty} PCS of ${targetLine.itemCode} (${targetLine.variant}) — ${newNote.reason}`,
      },
    ],
    auditLogs: [
      ...sale.auditLogs,
      {
        id: `aud-${Date.now()}`,
        timestamp: nowStr,
        user: input.approver,
        role: 'STORE_MANAGER',
        ipAddress: '10.42.18.24',
        action: input.type === 'MUSHAK_6_7' ? 'ISSUE_MUSHAK_6_7_CREDIT_NOTE' : 'ISSUE_EXCHANGE_VOUCHER',
        summary: `Immutable Mushak 6.3 (${sale.mushak63No}) preserved; issued ${noteNo} (${voucherRef}) for ${safeQty} PCS.`,
      },
    ],
  };
}

export function computeShiftZReport(sales: PosSaleRecord[]): ShiftZSummary {
  const openingFloat = 250.0;
  let retailCount = 0;
  let wholesaleCount = 0;
  let totalPcsSold = 0;
  let grossSales = 0;
  let totalDiscount = 0;
  let vatMushak63Total = 0;
  let mushak67ReturnsTotal = 0;
  let netSales = 0;
  let cashCollected = 0;
  let cardCollected = 0;
  let mfsCollected = 0;
  let storeCreditUsed = 0;
  let onAccountCredit = 0;

  for (const s of sales) {
    if (s.mode === 'RETAIL') retailCount++;
    else wholesaleCount++;
    totalPcsSold += s.totalQtyPcs;
    grossSales += s.grossAmount;
    totalDiscount += s.totalDiscount;
    vatMushak63Total += s.vatAmount;
    netSales += s.netPayable;
    cashCollected += s.payments.cashPaid;
    cardCollected += s.payments.cardPaid;
    mfsCollected += s.payments.mfsPaid;
    storeCreditUsed += s.payments.storeCreditPaid;
    onAccountCredit += s.payments.onAccountCredit;
    for (const adj of s.adjustments) {
      if (adj.type === 'MUSHAK_6_7') mushak67ReturnsTotal += adj.amount;
    }
  }

  return {
    shiftId: 'SHF-2026-1225-A',
    openedAt: '2026-12-25 09:00',
    cashier: 'Tanvir Ahmed (POS-04)',
    branch: 'Dhaka Gulshan Flagship & Central Hub',
    invoiceCount: sales.length,
    retailCount,
    wholesaleCount,
    totalPcsSold,
    grossSales: round2(grossSales),
    totalDiscount: round2(totalDiscount),
    vatMushak63Total: round2(vatMushak63Total),
    mushak67ReturnsTotal: round2(mushak67ReturnsTotal),
    netSales: round2(netSales),
    cashCollected: round2(cashCollected),
    cardCollected: round2(cardCollected),
    mfsCollected: round2(mfsCollected),
    storeCreditUsed: round2(storeCreditUsed),
    onAccountCredit: round2(onAccountCredit),
    openingFloat,
    expectedDrawerCash: round2(openingFloat + cashCollected),
  };
}

// ============================================================================
// SEED CATALOG, CUSTOMERS, VARIANTS, SALES (INCLUDING #EL-POS-2026-11402)
// ============================================================================

export const INITIAL_POS_STYLES: PosProductStyle[] = [
  {
    id: 'sty-ff-polo-009',
    styleCode: 'FF-POLO-009',
    name: 'Signature Pique Knit Polo (220 GSM)',
    category: 'Knitwear / Polo',
    mrp: 18.5,
    wholesalePrice: 12.2,
    dealerPrice: 10.8,
    vatRate: 0.075,
    colors: ['Navy', 'Olive', 'White'],
    defaultRatio: { ...DEFAULT_WHOLESALE_RATIO }, // 1:2:3:3:2:1 (12 PCS/pack)
  },
  {
    id: 'sty-zr-denim-03',
    styleCode: 'ZR-DENIM-03',
    name: 'Selvedge Tapered Denim Trouser',
    category: 'Denim / Woven',
    mrp: 36.0,
    wholesalePrice: 24.5,
    dealerPrice: 21.8,
    vatRate: 0.075,
    colors: ['Indigo', 'Charcoal'],
    defaultRatio: { ...DEFAULT_WHOLESALE_RATIO },
  },
  {
    id: 'sty-nd-hoodie-02',
    styleCode: 'NORDIC-HD-02',
    name: 'Brushed Fleece Export Hoodie (340 GSM)',
    category: 'Winter Fleece',
    mrp: 42.0,
    wholesalePrice: 28.0,
    dealerPrice: 25.0,
    vatRate: 0.075,
    colors: ['Heather Grey', 'Jet Black'],
    defaultRatio: { ...DEFAULT_WHOLESALE_RATIO },
  },
];

function generateInitialVariants(): PosVariant[] {
  const variants: PosVariant[] = [];
  let barcodeSeq = 894120001001;
  for (const style of INITIAL_POS_STYLES) {
    for (const color of style.colors) {
      const colorCode = color.replace(/\s+/g, '').slice(0, 3).toUpperCase();
      for (const size of STANDARD_SIZES) {
        barcodeSeq += 1;
        variants.push({
          id: `var-${style.styleCode}-${colorCode}-${size}`.toLowerCase(),
          styleCode: style.styleCode,
          productName: style.name,
          sku: `${style.styleCode}-${colorCode}-${size}`,
          barcode: String(barcodeSeq),
          color,
          size,
          mrp: style.mrp,
          wholesalePrice: style.wholesalePrice,
          dealerPrice: style.dealerPrice,
          vatRate: style.vatRate,
          stockRetail: size === 'M' || size === 'L' ? 42 : 24,
          stockBulk: size === 'M' || size === 'L' ? 480 : 260,
        });
      }
    }
  }
  return variants;
}

export const INITIAL_POS_VARIANTS: PosVariant[] = generateInitialVariants();

export const INITIAL_POS_CUSTOMERS: PosCustomer[] = [
  {
    id: 'cust-walkin',
    code: 'WALK-IN',
    name: 'Walk-In Retail Customer',
    type: 'RETAIL',
    bin13: '0000000000000',
    phone: '+880 1711-000000',
    branch: 'Dhaka Gulshan Flagship',
    creditLimit: 0,
    creditUsed: 0,
    storeCreditBalance: 45.0,
  },
  {
    id: 'cust-dlr-01',
    code: 'DLR-DHK-01',
    name: 'Bengal Apparel Distributors Ltd.',
    type: 'DEALER',
    bin13: '0019283746501',
    phone: '+880 1713-448821',
    branch: 'Dhaka Central Wholesale Hub',
    creditLimit: 50000,
    creditUsed: 18450,
    storeCreditBalance: 320.0,
  },
  {
    id: 'cust-dlr-02',
    code: 'DLR-CTG-02',
    name: 'Port City Fashion Trading Co.',
    type: 'DEALER',
    bin13: '0028475619204',
    phone: '+880 1819-332190',
    branch: 'Chattogram Agrabad Depot',
    creditLimit: 35000,
    creditUsed: 29800,
    storeCreditBalance: 0,
  },
  {
    id: 'cust-whl-03',
    code: 'WHL-SYL-03',
    name: 'Surma Valley Retail Syndicate',
    type: 'WHOLESALE',
    bin13: '0034918273608',
    phone: '+880 1911-776542',
    branch: 'Sylhet Zindabazar Trade Center',
    creditLimit: 25000,
    creditUsed: 6200,
    storeCreditBalance: 150.0,
  },
];

export const INITIAL_POS_SALES: PosSaleRecord[] = [
  {
    id: 'sale-11402',
    invoiceNo: 'EL-POS-2026-11402',
    mushak63No: 'M63-DHK-2026-088412',
    mode: 'WHOLESALE',
    date: '2026-12-25 14:22',
    branch: 'Dhaka Gulshan Flagship & Central Hub',
    cashier: 'Tanvir Ahmed (POS-04)',
    status: 'PARTIAL_RETURN',
    approvalStatus: 'APPROVED',
    customer: {
      id: 'cust-dlr-01',
      code: 'DLR-DHK-01',
      name: 'Bengal Apparel Distributors Ltd.',
      type: 'DEALER',
      bin13: '0019283746501',
      creditLimit: 50000,
      remainingCreditLimit: 31550,
    },
    totalQtyPcs: 36,
    grossAmount: 554.4,
    totalDiscount: 24.4,
    vatAmount: 39.75,
    netPayable: 569.75,
    lines: [
      {
        id: 'ln-1',
        itemCode: 'FF-POLO-009-NAV-M',
        description: 'Signature Pique Knit Polo (220 GSM)',
        variant: 'Navy / M',
        soldQty: 12,
        returnQty: 2,
        exchangeQty: 0,
        unitPrice: 10.8,
        discount: 4.8,
        netAmount: 124.8,
        status: 'PARTIAL_RETURN',
      },
      {
        id: 'ln-2',
        itemCode: 'FF-POLO-009-NAV-L',
        description: 'Signature Pique Knit Polo (220 GSM)',
        variant: 'Navy / L',
        soldQty: 12,
        returnQty: 0,
        exchangeQty: 1,
        unitPrice: 10.8,
        discount: 4.8,
        netAmount: 124.8,
        status: 'EXCHANGED',
      },
      {
        id: 'ln-3',
        itemCode: 'ZR-DENIM-03-IND-L',
        description: 'Selvedge Tapered Denim Trouser',
        variant: 'Indigo / L',
        soldQty: 12,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: 24.6,
        discount: 14.8,
        netAmount: 280.4,
        status: 'SOLD',
      },
    ],
    payments: {
      cashPaid: 120.0,
      cardPaid: 180.0,
      cardTxId: 'VISA-AUTH-994821',
      mfsPaid: 119.75,
      mfsProvider: 'bKash',
      mfsTrxId: 'BKH9K28L41M',
      storeCreditPaid: 0,
      onAccountCredit: 150.0,
    },
    adjustments: [
      {
        id: 'adj-seed-1',
        noteNo: 'M67-2026-0411',
        type: 'MUSHAK_6_7',
        issuedAt: '2026-12-25 15:05',
        itemCode: 'FF-POLO-009-NAV-M',
        variant: 'Navy / M',
        qty: 2,
        amount: 20.8,
        reason: 'Minor stitching snag found during dealer QC unpacking',
        approvedBy: 'Mahmudul Hasan (Plant Head)',
        voucherRef: 'JV-ADJ-2026-411',
      },
      {
        id: 'adj-seed-2',
        noteNo: 'EX-2026-0198',
        type: 'EXCHANGE',
        issuedAt: '2026-12-25 15:18',
        itemCode: 'FF-POLO-009-NAV-L',
        variant: 'Navy / L -> XL',
        qty: 1,
        amount: 10.4,
        reason: 'Size swap requested by dealer showroom',
        approvedBy: 'Mahmudul Hasan (Plant Head)',
        voucherRef: 'EX-CH-2026-198',
      },
    ],
    glVoucherNo: 'JV-POS-2026-11402',
    glLines: [
      { accountCode: '1010-CASH', accountName: 'POS Cash-in-Hand (Showroom Drawer)', debit: 120.0, credit: 0 },
      { accountCode: '1025-BANK', accountName: 'Merchant Card Settlement Clearing (Bank)', debit: 180.0, credit: 0 },
      { accountCode: '1030-MFS', accountName: 'MFS Clearing Account (bKash)', debit: 119.75, credit: 0 },
      { accountCode: '1210-AR', accountName: 'Accounts Receivable — Wholesale & Dealer Ledger', debit: 150.0, credit: 0 },
      { accountCode: '4010-REV', accountName: 'Operating Sales Revenue (POS & Wholesale)', debit: 0, credit: 530.0 },
      { accountCode: '2210-VAT', accountName: 'Output VAT Payable — NBR Mushak 6.3', debit: 0, credit: 39.75 },
    ],
    timeline: [
      {
        id: 'tl-1',
        timestamp: '2026-12-25 14:20',
        stage: 'Wholesale Matrix Built',
        actor: 'Tanvir Ahmed (POS-04)',
        detail: '36 PCS expanded via 1:2:3:3:2:1 size ratio from WH-BULK.',
      },
      {
        id: 'tl-2',
        timestamp: '2026-12-25 14:21',
        stage: 'BIN & Credit Limit Verified',
        actor: 'ERP Policy Engine',
        detail: '13-digit BIN 0019283746501 valid; AR exposure within $50,000 limit.',
      },
      {
        id: 'tl-3',
        timestamp: '2026-12-25 14:22',
        stage: 'Mushak 6.3 & CORE-10 GL Posted',
        actor: 'Tanvir Ahmed (POS-04)',
        detail: 'Invoice EL-POS-2026-11402 posted (DR $569.75 = CR $569.75).',
      },
      {
        id: 'tl-4',
        timestamp: '2026-12-25 15:05',
        stage: 'Mushak 6.7 Credit Note Issued',
        actor: 'Mahmudul Hasan (Plant Head)',
        detail: 'Issued M67-2026-0411 for 2 PCS Navy/M without mutating Mushak 6.3.',
      },
    ],
    auditLogs: [
      {
        id: 'aud-1',
        timestamp: '2026-12-25 14:22',
        user: 'Tanvir Ahmed',
        role: 'POS_CASHIER',
        ipAddress: '10.42.18.14',
        action: 'POST_MUSHAK_6_3_INVOICE',
        summary: 'Created immutable invoice EL-POS-2026-11402 & balanced journal JV-POS-2026-11402.',
      },
      {
        id: 'aud-2',
        timestamp: '2026-12-25 15:05',
        user: 'Mahmudul Hasan',
        role: 'PLANT_HEAD',
        ipAddress: '10.42.18.09',
        action: 'APPROVE_MUSHAK_6_7_RETURN',
        summary: 'Approved credit note M67-2026-0411 (2 PCS) linked to immutable Mushak 6.3.',
      },
    ],
  },
  {
    id: 'sale-11401',
    invoiceNo: 'EL-POS-2026-11401',
    mushak63No: 'M63-DHK-2026-088411',
    mode: 'RETAIL',
    date: '2026-12-25 13:10',
    branch: 'Dhaka Gulshan Flagship',
    cashier: 'Tanvir Ahmed (POS-04)',
    status: 'POSTED',
    approvalStatus: 'APPROVED',
    customer: {
      id: 'cust-walkin',
      code: 'WALK-IN',
      name: 'Walk-In Retail Customer',
      type: 'RETAIL',
      bin13: '0000000000000',
      creditLimit: 0,
      remainingCreditLimit: 0,
    },
    totalQtyPcs: 3,
    grossAmount: 96.5,
    totalDiscount: 0,
    vatAmount: 6.73,
    netPayable: 96.5,
    lines: [
      {
        id: 'ln-r1',
        itemCode: 'FF-POLO-009-NAV-L',
        description: 'Signature Pique Knit Polo (220 GSM)',
        variant: 'Navy / L',
        soldQty: 1,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: 18.5,
        discount: 0,
        netAmount: 18.5,
        status: 'SOLD',
      },
      {
        id: 'ln-r2',
        itemCode: 'ZR-DENIM-03-IND-M',
        description: 'Selvedge Tapered Denim Trouser',
        variant: 'Indigo / M',
        soldQty: 1,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: 36.0,
        discount: 0,
        netAmount: 36.0,
        status: 'SOLD',
      },
      {
        id: 'ln-r3',
        itemCode: 'NORDIC-HD-02-HEA-L',
        description: 'Brushed Fleece Export Hoodie (340 GSM)',
        variant: 'Heather Grey / L',
        soldQty: 1,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: 42.0,
        discount: 0,
        netAmount: 42.0,
        status: 'SOLD',
      },
    ],
    payments: {
      cashPaid: 50.0,
      cardPaid: 0,
      cardTxId: '',
      mfsPaid: 46.5,
      mfsProvider: 'Nagad',
      mfsTrxId: 'NGD771029384',
      storeCreditPaid: 0,
      onAccountCredit: 0,
    },
    adjustments: [],
    glVoucherNo: 'JV-POS-2026-11401',
    glLines: [
      { accountCode: '1010-CASH', accountName: 'POS Cash-in-Hand (Showroom Drawer)', debit: 50.0, credit: 0 },
      { accountCode: '1030-MFS', accountName: 'MFS Clearing Account (Nagad)', debit: 46.5, credit: 0 },
      { accountCode: '4010-REV', accountName: 'Operating Sales Revenue (POS & Wholesale)', debit: 0, credit: 89.77 },
      { accountCode: '2210-VAT', accountName: 'Output VAT Payable — NBR Mushak 6.3', debit: 0, credit: 6.73 },
    ],
    timeline: [
      {
        id: 'tl-r1',
        timestamp: '2026-12-25 13:10',
        stage: 'HID Barcode Scan & Retail Checkout',
        actor: 'Tanvir Ahmed (POS-04)',
        detail: '3 PCS scanned from SR-RETAIL (MRP VAT-inclusive back-calculated).',
      },
    ],
    auditLogs: [
      {
        id: 'aud-r1',
        timestamp: '2026-12-25 13:10',
        user: 'Tanvir Ahmed',
        role: 'POS_CASHIER',
        ipAddress: '10.42.18.14',
        action: 'POST_RETAIL_POS_SALE',
        summary: 'Issued Mushak 6.3 M63-DHK-2026-088411 & balanced journal JV-POS-2026-11401.',
      },
    ],
  },
];

export const INITIAL_STOCK_LEDGER: StockLedgerEntry[] = [
  {
    id: 'stk-1',
    timestamp: '2026-12-25 14:22',
    refNo: 'EL-POS-2026-11402',
    sku: 'FF-POLO-009-NAV-M',
    styleCode: 'FF-POLO-009',
    variant: 'Navy / M',
    location: 'WH-BULK',
    movementType: 'WHOLESALE_DISPATCH',
    qtyChange: -12,
    balanceAfter: 480,
    actor: 'Tanvir Ahmed',
  },
  {
    id: 'stk-2',
    timestamp: '2026-12-25 15:05',
    refNo: 'M67-2026-0411',
    sku: 'FF-POLO-009-NAV-M',
    styleCode: 'FF-POLO-009',
    variant: 'Navy / M',
    location: 'WH-BULK',
    movementType: 'MUSHAK_6_7_RETURN',
    qtyChange: 2,
    balanceAfter: 482,
    actor: 'Mahmudul Hasan',
  },
  {
    id: 'stk-3',
    timestamp: '2026-12-25 13:10',
    refNo: 'EL-POS-2026-11401',
    sku: 'FF-POLO-009-NAV-L',
    styleCode: 'FF-POLO-009',
    variant: 'Navy / L',
    location: 'SR-RETAIL',
    movementType: 'POS_SALE',
    qtyChange: -1,
    balanceAfter: 42,
    actor: 'Tanvir Ahmed',
  },
];

/**
 * Create a new immutable PosSaleRecord from current POS cart + split payment.
 */
export function createPosSaleRecord(params: {
  mode: PosMode;
  cart: PosCartLine[];
  customer: PosCustomer;
  payments: SplitPaymentBreakdown;
  orderDiscount: number;
  branch: string;
  cashier: string;
  nextSequence: number;
}): PosSaleRecord {
  const { mode, cart, customer, payments, orderDiscount, branch, cashier, nextSequence } = params;
  const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
  const invoiceNo = `EL-POS-2026-${nextSequence}`;
  const mushak63No = `M63-DHK-2026-08${nextSequence}`;
  const glVoucherNo = `JV-POS-2026-${nextSequence}`;

  let totalQtyPcs = 0;
  let grossAmount = 0;
  let lineDiscountTotal = 0;
  let vatAmount = 0;
  let netPayable = 0;

  const lines = cart.map((c, idx) => {
    totalQtyPcs += c.qty;
    const lineGross = round2(c.unitPrice * c.qty);
    grossAmount += lineGross;
    lineDiscountTotal += c.discount;
    const afterLineDisc = Math.max(0, round2(lineGross - c.discount));

    if (c.vatInclusive) {
      const calc = backCalculateVatInclusive(afterLineDisc, c.vatRate);
      vatAmount += calc.vat;
      netPayable += calc.gross;
      return {
        id: `ln-${nextSequence}-${idx + 1}`,
        itemCode: c.sku,
        description: c.description,
        variant: c.variantLabel,
        soldQty: c.qty,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: c.unitPrice,
        discount: c.discount,
        netAmount: calc.gross,
        status: 'SOLD' as const,
      };
    } else {
      const calc = calculateVatExclusive(afterLineDisc, c.vatRate);
      vatAmount += calc.vat;
      netPayable += calc.gross;
      return {
        id: `ln-${nextSequence}-${idx + 1}`,
        itemCode: c.sku,
        description: c.description,
        variant: c.variantLabel,
        soldQty: c.qty,
        returnQty: 0,
        exchangeQty: 0,
        unitPrice: c.unitPrice,
        discount: c.discount,
        netAmount: afterLineDisc,
        status: 'SOLD' as const,
      };
    }
  });

  const totalDiscount = round2(lineDiscountTotal + orderDiscount);
  if (orderDiscount > 0) {
    netPayable = Math.max(0, round2(netPayable - orderDiscount));
    const recalc = backCalculateVatInclusive(netPayable, 0.075);
    vatAmount = recalc.vat;
  }

  grossAmount = round2(grossAmount);
  vatAmount = round2(vatAmount);
  netPayable = round2(netPayable);

  const glLines = buildBalancedGlJournal({
    payments,
    netPayable,
    vatAmount,
    totalDiscount,
    grossBeforeDiscount: grossAmount,
  });

  const remainingCreditLimit = Math.max(
    0,
    round2(customer.creditLimit - (customer.creditUsed + payments.onAccountCredit))
  );

  return {
    id: `sale-${nextSequence}`,
    invoiceNo,
    mushak63No,
    mode,
    date: nowStr,
    branch,
    cashier,
    status: 'POSTED',
    approvalStatus: 'APPROVED',
    customer: {
      id: customer.id,
      code: customer.code,
      name: customer.name,
      type: customer.type,
      bin13: customer.bin13,
      creditLimit: customer.creditLimit,
      remainingCreditLimit,
    },
    totalQtyPcs,
    grossAmount,
    totalDiscount,
    vatAmount,
    netPayable,
    lines,
    payments,
    adjustments: [],
    glVoucherNo,
    glLines,
    timeline: [
      {
        id: `tl-${nextSequence}-1`,
        timestamp: nowStr,
        stage: mode === 'RETAIL' ? 'Retail Barcode Checkout' : 'Wholesale Ratio Matrix Confirmed',
        actor: cashier,
        detail: `${totalQtyPcs} PCS deducted from ${mode === 'RETAIL' ? 'SR-RETAIL' : 'WH-BULK'}.`,
      },
      {
        id: `tl-${nextSequence}-2`,
        timestamp: nowStr,
        stage: 'Mushak 6.3 & CORE-10 GL Posted',
        actor: cashier,
        detail: `Immutable invoice ${invoiceNo} (${mushak63No}) posted with balanced GL ${glVoucherNo}.`,
      },
    ],
    auditLogs: [
      {
        id: `aud-${nextSequence}-1`,
        timestamp: nowStr,
        user: cashier,
        role: 'POS_CASHIER',
        ipAddress: '10.42.18.14',
        action: mode === 'RETAIL' ? 'POST_RETAIL_POS_SALE' : 'POST_WHOLESALE_DEALER_SALE',
        summary: `Issued ${invoiceNo} (${mushak63No}), Net ${netPayable.toFixed(2)}, GL ${glVoucherNo} balanced.`,
      },
    ],
  };
}
