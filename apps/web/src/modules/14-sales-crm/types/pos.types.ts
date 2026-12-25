export type PosMode = 'RETAIL' | 'WHOLESALE';

export type PosBottomTab =
  | 'POS_TERMINAL'
  | 'SALES_HISTORY'
  | 'STOCK_LEDGER'
  | 'CUSTOMER_AR'
  | 'SHIFT_Z_REPORT';

export type SizeCode = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const STANDARD_SIZES: SizeCode[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const DEFAULT_WHOLESALE_RATIO: Record<SizeCode, number> = {
  XS: 1,
  S: 2,
  M: 3,
  L: 3,
  XL: 2,
  XXL: 1,
};

export interface PosProductStyle {
  id: string;
  styleCode: string;
  name: string;
  category: string;
  mrp: number; // VAT-inclusive retail price (USD base; converted by currency helper)
  wholesalePrice: number;
  dealerPrice: number;
  vatRate: number; // e.g., 0.075 (7.5% NBR Mushak 6.3 garment VAT)
  colors: string[];
  defaultRatio: Record<SizeCode, number>;
}

export interface PosVariant {
  id: string;
  styleCode: string;
  productName: string;
  sku: string;
  barcode: string;
  color: string;
  size: SizeCode;
  mrp: number;
  wholesalePrice: number;
  dealerPrice: number;
  vatRate: number;
  stockRetail: number; // SR-RETAIL (PCS)
  stockBulk: number; // WH-BULK (PCS)
}

export interface PosCustomer {
  id: string;
  code: string;
  name: string;
  type: 'RETAIL' | 'WHOLESALE' | 'DEALER';
  bin13: string; // 13-digit NBR BIN (required for Wholesale / Dealership Mushak 6.3)
  phone: string;
  branch: string;
  creditLimit: number;
  creditUsed: number;
  storeCreditBalance: number;
}

export interface PosCartLine {
  id: string;
  variantId: string;
  sku: string;
  barcode: string;
  styleCode: string;
  description: string;
  variantLabel: string; // e.g., "Navy / L"
  qty: number;
  unitPrice: number;
  discount: number;
  vatRate: number;
  vatInclusive: boolean;
  sourceLocation: 'SR-RETAIL' | 'WH-BULK';
}

export interface SplitPaymentBreakdown {
  cashPaid: number;
  cardPaid: number;
  cardTxId: string;
  mfsPaid: number;
  mfsProvider: 'bKash' | 'Nagad' | 'Rocket' | 'Upay';
  mfsTrxId: string;
  storeCreditPaid: number;
  onAccountCredit: number;
}

export interface SaleLineItem {
  id: string;
  itemCode: string;
  description: string;
  variant: string;
  soldQty: number;
  returnQty: number;
  exchangeQty: number;
  unitPrice: number;
  discount: number;
  netAmount: number;
  status: 'SOLD' | 'PARTIAL_RETURN' | 'EXCHANGED' | 'RETURNED';
}

export interface MushakAdjustmentNote {
  id: string;
  noteNo: string; // e.g., M67-2026-0412 or EX-2026-0198
  type: 'MUSHAK_6_7' | 'MUSHAK_6_8' | 'EXCHANGE';
  issuedAt: string;
  itemCode: string;
  variant: string;
  qty: number;
  amount: number;
  reason: string;
  approvedBy: string;
  voucherRef: string;
}

export interface GlPostingLine {
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface OrderTimelineEvent {
  id: string;
  timestamp: string;
  stage: string;
  actor: string;
  detail: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  user: string;
  role: string;
  ipAddress: string;
  action: string;
  summary: string;
}

export interface PosSaleRecord {
  id: string;
  invoiceNo: string; // e.g., EL-POS-2026-11402
  mushak63No: string; // Immutable NBR Mushak 6.3 challan number
  mode: PosMode;
  date: string;
  branch: string;
  cashier: string;
  status: 'POSTED' | 'PARTIAL_RETURN' | 'EXCHANGED';
  approvalStatus: 'APPROVED';
  customer: {
    id: string;
    code: string;
    name: string;
    type: 'RETAIL' | 'WHOLESALE' | 'DEALER';
    bin13: string;
    creditLimit: number;
    remainingCreditLimit: number;
  };
  totalQtyPcs: number;
  grossAmount: number;
  totalDiscount: number;
  vatAmount: number;
  netPayable: number;
  lines: SaleLineItem[];
  payments: SplitPaymentBreakdown;
  adjustments: MushakAdjustmentNote[];
  glVoucherNo: string;
  glLines: GlPostingLine[];
  timeline: OrderTimelineEvent[];
  auditLogs: AuditLogEntry[];
}

export interface StockLedgerEntry {
  id: string;
  timestamp: string;
  refNo: string;
  sku: string;
  styleCode: string;
  variant: string;
  location: 'SR-RETAIL' | 'WH-BULK';
  movementType: 'POS_SALE' | 'WHOLESALE_DISPATCH' | 'MUSHAK_6_7_RETURN' | 'INTERNAL_TRANSFER';
  qtyChange: number;
  balanceAfter: number;
  actor: string;
}

export interface ShiftZSummary {
  shiftId: string;
  openedAt: string;
  cashier: string;
  branch: string;
  invoiceCount: number;
  retailCount: number;
  wholesaleCount: number;
  totalPcsSold: number;
  grossSales: number;
  totalDiscount: number;
  vatMushak63Total: number;
  mushak67ReturnsTotal: number;
  netSales: number;
  cashCollected: number;
  cardCollected: number;
  mfsCollected: number;
  storeCreditUsed: number;
  onAccountCredit: number;
  openingFloat: number;
  expectedDrawerCash: number;
}
