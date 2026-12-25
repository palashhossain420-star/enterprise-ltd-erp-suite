import {
  ArrowLeftRight,
  Barcode,
  Building2,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Keyboard,
  Layers,
  Package,
  Printer,
  Receipt,
  Search,
  ShoppingCart,
  Trash2,
  Users,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GlassCard } from '../../components/GlassCard';
import { useHidBarcodeScanner } from '../../hooks/useHidBarcodeScanner';
import { useErp } from '../../store/ErpContext';
import { formatMoney } from '../../utils/currency';
import { SaleDetailsAuditModal } from './components/SaleDetailsAuditModal';
import {
  appendMushak67Adjustment,
  backCalculateVatInclusive,
  calculateVatExclusive,
  computeShiftZReport,
  createPosSaleRecord,
  INITIAL_POS_CUSTOMERS,
  INITIAL_POS_SALES,
  INITIAL_POS_STYLES,
  INITIAL_POS_VARIANTS,
  INITIAL_STOCK_LEDGER,
  round2,
  validateBin13,
} from './services/posService';
import {
  PosBottomTab,
  PosCartLine,
  PosCustomer,
  PosMode,
  PosSaleRecord,
  PosVariant,
  SizeCode,
  SplitPaymentBreakdown,
  STANDARD_SIZES,
  StockLedgerEntry,
} from './types/pos.types';

export const UnifiedPosStudio: React.FC = () => {
  const { activeCompany, currency, fxRateUsdBdt, showToast } = useErp();

  // Core navigation & mode
  const [bottomTab, setBottomTab] = useState<PosBottomTab>('POS_TERMINAL');
  const [mode, setMode] = useState<PosMode>('RETAIL');

  // Master live state
  const [variants, setVariants] = useState<PosVariant[]>(INITIAL_POS_VARIANTS);
  const [customers, setCustomers] = useState<PosCustomer[]>(INITIAL_POS_CUSTOMERS);
  const [sales, setSales] = useState<PosSaleRecord[]>(INITIAL_POS_SALES);
  const [stockLedger, setStockLedger] = useState<StockLedgerEntry[]>(INITIAL_STOCK_LEDGER);
  const [nextSeq, setNextSeq] = useState<number>(11403);

  // Selected customer & editable BIN override for validation
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>(INITIAL_POS_CUSTOMERS[0].id);
  const [binOverride, setBinOverride] = useState<string>(INITIAL_POS_CUSTOMERS[0].bin13);

  // Retail barcode input
  const [barcodeQuery, setBarcodeQuery] = useState<string>('');

  // Wholesale style search + color x size matrix (1:2:3:3:2:1 auto-fill)
  const [styleSearch, setStyleSearch] = useState<string>('FF-POLO-009');
  const [selectedStyleCode, setSelectedStyleCode] = useState<string>('FF-POLO-009');
  const [packMultiplier, setPackMultiplier] = useState<number>(1);
  const [priceTier, setPriceTier] = useState<'WHOLESALE' | 'DEALER'>('DEALER');
  const [matrix, setMatrix] = useState<Record<string, Record<SizeCode, number>>>({});

  // Cart & split payments
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [orderDiscount, setOrderDiscount] = useState<number>(0);
  const [payments, setPayments] = useState<SplitPaymentBreakdown>({
    cashPaid: 0,
    cardPaid: 0,
    cardTxId: '',
    mfsPaid: 0,
    mfsProvider: 'bKash',
    mfsTrxId: '',
    storeCreditPaid: 0,
    onAccountCredit: 0,
  });

  // Sale Details & Audit Modal state
  const [activeSaleId, setActiveSaleId] = useState<string | null>(null);

  // Stock Ledger inline transfer state
  const [transferVariantId, setTransferVariantId] = useState<string>(INITIAL_POS_VARIANTS[0].id);
  const [transferDir, setTransferDir] = useState<'BULK_TO_RETAIL' | 'RETAIL_TO_BULK'>('BULK_TO_RETAIL');
  const [transferQty, setTransferQty] = useState<number>(12);

  // Refs for keyboard shortcuts
  const barcodeInputRef = useRef<HTMLInputElement | null>(null);
  const styleSearchRef = useRef<HTMLInputElement | null>(null);
  const customerSelectRef = useRef<HTMLSelectElement | null>(null);
  const discountInputRef = useRef<HTMLInputElement | null>(null);
  const cashInputRef = useRef<HTMLInputElement | null>(null);

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId) || customers[0],
    [customers, selectedCustomerId]
  );

  const activeStyle = useMemo(
    () =>
      INITIAL_POS_STYLES.find((s) => s.styleCode === selectedStyleCode) || INITIAL_POS_STYLES[0],
    [selectedStyleCode]
  );

  const activeSale = useMemo(
    () => sales.find((s) => s.id === activeSaleId) || null,
    [sales, activeSaleId]
  );

  // Keep BIN synced when customer changes
  useEffect(() => {
    setBinOverride(selectedCustomer.bin13);
  }, [selectedCustomer.id, selectedCustomer.bin13]);

  // Switch default customer cleanly when toggling mode
  useEffect(() => {
    if (mode === 'WHOLESALE' && selectedCustomer.type === 'RETAIL') {
      const firstDealer = customers.find((c) => c.type !== 'RETAIL');
      if (firstDealer) setSelectedCustomerId(firstDealer.id);
    }
  }, [mode, selectedCustomer.type, customers]);

  // Auto-fill 1:2:3:3:2:1 size-ratio matrix whenever style or packMultiplier changes
  const applyRatioAutoFill = useCallback(
    (styleCode: string, packs: number) => {
      const style = INITIAL_POS_STYLES.find((s) => s.styleCode === styleCode);
      if (!style) return;
      const nextMatrix: Record<string, Record<SizeCode, number>> = {};
      for (const color of style.colors) {
        nextMatrix[color] = {
          XS: style.defaultRatio.XS * packs,
          S: style.defaultRatio.S * packs,
          M: style.defaultRatio.M * packs,
          L: style.defaultRatio.L * packs,
          XL: style.defaultRatio.XL * packs,
          XXL: style.defaultRatio.XXL * packs,
        };
      }
      setMatrix(nextMatrix);
    },
    []
  );

  useEffect(() => {
    applyRatioAutoFill(selectedStyleCode, packMultiplier);
  }, [selectedStyleCode, packMultiplier, applyRatioAutoFill]);

  // Instant 1 PCS Retail Barcode scan handler
  const addRetailBarcodeToCart = useCallback(
    (code: string) => {
      const trimmed = code.trim();
      if (!trimmed) return;
      const variant = variants.find(
        (v) =>
          v.barcode.toLowerCase() === trimmed.toLowerCase() ||
          v.sku.toLowerCase() === trimmed.toLowerCase()
      );
      if (!variant) {
        showToast(`Barcode / SKU "${trimmed}" not found in showroom catalog.`, 'error');
        return;
      }

      const existingInCart = cart.find(
        (c) => c.variantId === variant.id && c.sourceLocation === 'SR-RETAIL'
      );
      const nextQty = (existingInCart?.qty || 0) + 1;
      if (nextQty > variant.stockRetail) {
        showToast(
          `Insufficient SR-RETAIL stock for ${variant.sku} (Available: ${variant.stockRetail} PCS).`,
          'warning'
        );
        return;
      }

      setCart((prev) => {
        if (existingInCart) {
          return prev.map((c) => (c.id === existingInCart.id ? { ...c, qty: c.qty + 1 } : c));
        }
        return [
          ...prev,
          {
            id: `cart-${variant.id}-ret`,
            variantId: variant.id,
            sku: variant.sku,
            barcode: variant.barcode,
            styleCode: variant.styleCode,
            description: variant.productName,
            variantLabel: `${variant.color} / ${variant.size}`,
            qty: 1,
            unitPrice: variant.mrp,
            discount: 0,
            vatRate: variant.vatRate,
            vatInclusive: true,
            sourceLocation: 'SR-RETAIL',
          },
        ];
      });
      setBarcodeQuery('');
      showToast(`Added 1 PCS ${variant.sku} (${variant.color}/${variant.size}) at MRP`, 'success');
    },
    [variants, cart, showToast]
  );

  // Global USB HID Barcode Scanner Listener (Retail mode)
  useHidBarcodeScanner({
    enabled: bottomTab === 'POS_TERMINAL' && mode === 'RETAIL' && !activeSaleId,
    onScan: (scannedCode) => addRetailBarcodeToCart(scannedCode),
  });

  // Add Wholesale Color x Size Matrix to Cart (validating WH-BULK stock)
  const addWholesaleMatrixToCart = () => {
    const unitPrice = priceTier === 'DEALER' ? activeStyle.dealerPrice : activeStyle.wholesalePrice;
    const additions: PosCartLine[] = [];

    for (const color of activeStyle.colors) {
      for (const size of STANDARD_SIZES) {
        const qty = matrix[color]?.[size] || 0;
        if (qty <= 0) continue;
        const variant = variants.find(
          (v) => v.styleCode === activeStyle.styleCode && v.color === color && v.size === size
        );
        if (!variant) continue;
        const existingBulk = cart.find(
          (c) => c.variantId === variant.id && c.sourceLocation === 'WH-BULK'
        );
        const totalNeeded = qty + (existingBulk?.qty || 0);
        if (totalNeeded > variant.stockBulk) {
          showToast(
            `WH-BULK shortage for ${variant.sku}: requested ${totalNeeded} PCS, available ${variant.stockBulk} PCS.`,
            'error'
          );
          return;
        }
        additions.push({
          id: `cart-${variant.id}-bulk`,
          variantId: variant.id,
          sku: variant.sku,
          barcode: variant.barcode,
          styleCode: variant.styleCode,
          description: variant.productName,
          variantLabel: `${variant.color} / ${variant.size}`,
          qty,
          unitPrice,
          discount: 0,
          vatRate: variant.vatRate,
          vatInclusive: false,
          sourceLocation: 'WH-BULK',
        });
      }
    }

    if (additions.length === 0) {
      showToast('Enter at least 1 PCS in the Color × Size matrix before adding to cart.', 'warning');
      return;
    }

    setCart((prev) => {
      const next = [...prev];
      for (const add of additions) {
        const idx = next.findIndex((c) => c.id === add.id);
        if (idx >= 0) {
          next[idx] = { ...next[idx], qty: next[idx].qty + add.qty, unitPrice: add.unitPrice };
        } else {
          next.push(add);
        }
      }
      return next;
    });

    const totalPcsAdded = additions.reduce((s, a) => s + a.qty, 0);
    showToast(
      `Added ${totalPcsAdded} PCS of ${activeStyle.styleCode} (${priceTier} tier) from WH-BULK.`,
      'success'
    );
  };

  // Cart totals with VAT-inclusive back-calculation (Retail) vs VAT-exclusive (Wholesale)
  const cartSummary = useMemo(() => {
    let totalPcs = 0;
    let grossAmount = 0;
    let lineDiscount = 0;
    let vatAmount = 0;
    let netPayable = 0;

    for (const c of cart) {
      totalPcs += c.qty;
      const lineGross = round2(c.unitPrice * c.qty);
      grossAmount += lineGross;
      lineDiscount += c.discount;
      const afterDisc = Math.max(0, round2(lineGross - c.discount));
      if (c.vatInclusive) {
        const calc = backCalculateVatInclusive(afterDisc, c.vatRate);
        vatAmount += calc.vat;
        netPayable += calc.gross;
      } else {
        const calc = calculateVatExclusive(afterDisc, c.vatRate);
        vatAmount += calc.vat;
        netPayable += calc.gross;
      }
    }

    const totalDiscount = round2(lineDiscount + orderDiscount);
    if (orderDiscount > 0) {
      netPayable = Math.max(0, round2(netPayable - orderDiscount));
      vatAmount = backCalculateVatInclusive(netPayable, 0.075).vat;
    }

    const paidTotal = round2(
      payments.cashPaid +
        payments.cardPaid +
        payments.mfsPaid +
        payments.storeCreditPaid +
        payments.onAccountCredit
    );
    const balanceRemaining = round2(netPayable - paidTotal);

    return {
      totalPcs,
      grossAmount: round2(grossAmount),
      totalDiscount,
      vatAmount: round2(vatAmount),
      netPayable: round2(netPayable),
      paidTotal,
      balanceRemaining,
    };
  }, [cart, orderDiscount, payments]);

  const availableCustomerCredit = Math.max(
    0,
    round2(selectedCustomer.creditLimit - selectedCustomer.creditUsed)
  );
  const binValid = validateBin13(binOverride);

  // Auto-fill exact remaining balance into a chosen tender
  const fillRemainingInto = (channel: 'cashPaid' | 'cardPaid' | 'mfsPaid' | 'onAccountCredit') => {
    const rem = Math.max(0, cartSummary.balanceRemaining);
    if (rem <= 0) return;
    setPayments((prev) => ({
      ...prev,
      [channel]: round2(prev[channel] + rem),
    }));
  };

  // Complete & Post Sale (F8)
  const handleCompleteSale = useCallback(() => {
    if (cart.length === 0) {
      showToast('Cart is empty. Scan a barcode or add a wholesale style matrix first.', 'warning');
      return;
    }

    // Wholesale / Dealership compliance guards: 13-digit BIN + Credit Limit
    if (mode === 'WHOLESALE') {
      if (!binValid || binOverride === '0000000000000') {
        showToast(
          'Valid 13-digit NBR BIN is mandatory for Wholesale / Dealership Mushak 6.3 invoicing.',
          'error'
        );
        return;
      }
      if (payments.onAccountCredit > availableCustomerCredit) {
        showToast(
          `Credit limit exceeded! On-Account Credit (${formatMoney(
            payments.onAccountCredit,
            currency,
            fxRateUsdBdt
          )}) exceeds available limit (${formatMoney(
            availableCustomerCredit,
            currency,
            fxRateUsdBdt
          )}).`,
          'error'
        );
        return;
      }
    }

    if (payments.storeCreditPaid > selectedCustomer.storeCreditBalance) {
      showToast('Store Credit entered exceeds customer store credit balance.', 'error');
      return;
    }

    // If user left payment blank on quick checkout, auto-assign to Cash (Retail) or On-Account/Cash (Wholesale)
    let finalPayments = { ...payments };
    if (cartSummary.paidTotal === 0 && cartSummary.netPayable > 0) {
      finalPayments.cashPaid = cartSummary.netPayable;
    } else if (Math.abs(cartSummary.balanceRemaining) > 0.01) {
      showToast(
        `Split payment mismatch: Remaining balance is ${formatMoney(
          cartSummary.balanceRemaining,
          currency,
          fxRateUsdBdt
        )}. Use Quick-Fill or adjust tender.`,
        'warning'
      );
      return;
    }

    const customerWithBin: PosCustomer = { ...selectedCustomer, bin13: binOverride };

    const newSale = createPosSaleRecord({
      mode,
      cart,
      customer: customerWithBin,
      payments: finalPayments,
      orderDiscount,
      branch: `${activeCompany.name} — Flagship & Central Hub`,
      cashier: 'Tanvir Ahmed (POS-04)',
      nextSequence: nextSeq,
    });

    // Deduct stock from isolated SR-RETAIL or WH-BULK & append Stock Ledger
    const ledgerAdditions: StockLedgerEntry[] = [];
    setVariants((prev) =>
      prev.map((v) => {
        const retailCart = cart.find(
          (c) => c.variantId === v.id && c.sourceLocation === 'SR-RETAIL'
        );
        const bulkCart = cart.find(
          (c) => c.variantId === v.id && c.sourceLocation === 'WH-BULK'
        );
        if (!retailCart && !bulkCart) return v;
        const nextRetail = v.stockRetail - (retailCart?.qty || 0);
        const nextBulk = v.stockBulk - (bulkCart?.qty || 0);
        if (retailCart) {
          ledgerAdditions.push({
            id: `stk-${Date.now()}-${v.id}-ret`,
            timestamp: newSale.date,
            refNo: newSale.invoiceNo,
            sku: v.sku,
            styleCode: v.styleCode,
            variant: `${v.color} / ${v.size}`,
            location: 'SR-RETAIL',
            movementType: 'POS_SALE',
            qtyChange: -retailCart.qty,
            balanceAfter: nextRetail,
            actor: newSale.cashier,
          });
        }
        if (bulkCart) {
          ledgerAdditions.push({
            id: `stk-${Date.now()}-${v.id}-bulk`,
            timestamp: newSale.date,
            refNo: newSale.invoiceNo,
            sku: v.sku,
            styleCode: v.styleCode,
            variant: `${v.color} / ${v.size}`,
            location: 'WH-BULK',
            movementType: 'WHOLESALE_DISPATCH',
            qtyChange: -bulkCart.qty,
            balanceAfter: nextBulk,
            actor: newSale.cashier,
          });
        }
        return { ...v, stockRetail: nextRetail, stockBulk: nextBulk };
      })
    );

    if (ledgerAdditions.length > 0) {
      setStockLedger((prev) => [...ledgerAdditions, ...prev]);
    }

    // Update customer AR & store credit
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === selectedCustomer.id
          ? {
              ...c,
              bin13: binOverride,
              creditUsed: round2(c.creditUsed + finalPayments.onAccountCredit),
              storeCreditBalance: Math.max(
                0,
                round2(c.storeCreditBalance - finalPayments.storeCreditPaid)
              ),
            }
          : c
      )
    );

    setSales((prev) => [newSale, ...prev]);
    setNextSeq((n) => n + 1);
    setCart([]);
    setOrderDiscount(0);
    setPayments({
      cashPaid: 0,
      cardPaid: 0,
      cardTxId: '',
      mfsPaid: 0,
      mfsProvider: 'bKash',
      mfsTrxId: '',
      storeCreditPaid: 0,
      onAccountCredit: 0,
    });
    setActiveSaleId(newSale.id);
    showToast(
      `Posted Invoice #${newSale.invoiceNo} (Mushak 6.3: ${newSale.mushak63No}) with balanced CORE-10 GL.`,
      'success'
    );
  }, [
    cart,
    mode,
    binValid,
    binOverride,
    payments,
    availableCustomerCredit,
    selectedCustomer,
    cartSummary,
    orderDiscount,
    activeCompany.name,
    nextSeq,
    currency,
    fxRateUsdBdt,
    showToast,
  ]);

  // Handle non-mutating Mushak 6.7 / Exchange adjustment from Sale Details Modal
  const handleIssueAdjustment = useCallback(
    (
      saleId: string,
      payload: {
        lineId: string;
        type: 'MUSHAK_6_7' | 'EXCHANGE';
        qty: number;
        reason: string;
        approver: string;
      }
    ) => {
      setSales((prev) =>
        prev.map((s) => (s.id === saleId ? appendMushak67Adjustment(s, payload) : s))
      );
      showToast(
        payload.type === 'MUSHAK_6_7'
          ? 'Issued Mushak 6.7 Credit Note with balanced GL reversal. Original Mushak 6.3 preserved.'
          : 'Issued Exchange Voucher and logged immutable audit entry.',
        'success'
      );
    },
    [showToast]
  );

  // Internal Stock Transfer (WH-BULK <-> SR-RETAIL)
  const handleInternalTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    const target = variants.find((v) => v.id === transferVariantId);
    if (!target || transferQty <= 0) return;

    const fromLoc = transferDir === 'BULK_TO_RETAIL' ? 'WH-BULK' : 'SR-RETAIL';
    const toLoc = transferDir === 'BULK_TO_RETAIL' ? 'SR-RETAIL' : 'WH-BULK';
    const sourceAvail = fromLoc === 'WH-BULK' ? target.stockBulk : target.stockRetail;
    if (transferQty > sourceAvail) {
      showToast(`Insufficient ${fromLoc} stock (${sourceAvail} PCS available).`, 'error');
      return;
    }

    const nowStr = new Date().toISOString().replace('T', ' ').slice(0, 16);
    const refNo = `TRN-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const nextBulk = fromLoc === 'WH-BULK' ? target.stockBulk - transferQty : target.stockBulk + transferQty;
    const nextRetail =
      fromLoc === 'SR-RETAIL' ? target.stockRetail - transferQty : target.stockRetail + transferQty;

    setVariants((prev) =>
      prev.map((v) =>
        v.id === target.id ? { ...v, stockBulk: nextBulk, stockRetail: nextRetail } : v
      )
    );
    setStockLedger((prev) => [
      {
        id: `stk-${Date.now()}-in`,
        timestamp: nowStr,
        refNo,
        sku: target.sku,
        styleCode: target.styleCode,
        variant: `${target.color} / ${target.size}`,
        location: toLoc,
        movementType: 'INTERNAL_TRANSFER',
        qtyChange: transferQty,
        balanceAfter: toLoc === 'WH-BULK' ? nextBulk : nextRetail,
        actor: 'Storekeeper (Challan)',
      },
      {
        id: `stk-${Date.now()}-out`,
        timestamp: nowStr,
        refNo,
        sku: target.sku,
        styleCode: target.styleCode,
        variant: `${target.color} / ${target.size}`,
        location: fromLoc,
        movementType: 'INTERNAL_TRANSFER',
        qtyChange: -transferQty,
        balanceAfter: fromLoc === 'WH-BULK' ? nextBulk : nextRetail,
        actor: 'Storekeeper (Challan)',
      },
      ...prev,
    ]);
    showToast(`Transferred ${transferQty} PCS of ${target.sku} from ${fromLoc} to ${toLoc} (${refNo}).`, 'success');
  };

  // Global POS Keyboard Shortcuts (F1, F2, F3, F4, F6, F8, F9, Esc)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        setBottomTab('POS_TERMINAL');
        setTimeout(() => {
          if (mode === 'RETAIL') barcodeInputRef.current?.focus();
          else styleSearchRef.current?.focus();
        }, 20);
      } else if (e.key === 'F2') {
        e.preventDefault();
        setBottomTab('POS_TERMINAL');
        setMode((m) => (m === 'RETAIL' ? 'WHOLESALE' : 'RETAIL'));
      } else if (e.key === 'F3') {
        e.preventDefault();
        setBottomTab('POS_TERMINAL');
        customerSelectRef.current?.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        setBottomTab('POS_TERMINAL');
        discountInputRef.current?.focus();
      } else if (e.key === 'F6') {
        e.preventDefault();
        setBottomTab('POS_TERMINAL');
        cashInputRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (bottomTab === 'POS_TERMINAL' && !activeSaleId) {
          handleCompleteSale();
        }
      } else if (e.key === 'F9') {
        e.preventDefault();
        if (sales[0]) {
          setActiveSaleId(sales[0].id);
          showToast(`Opened Invoice #${sales[0].invoiceNo} for 80mm / Mushak 6.3 print.`, 'info');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, bottomTab, activeSaleId, handleCompleteSale, sales, showToast]);

  const shiftZ = useMemo(() => computeShiftZReport(sales), [sales]);

  const filteredStyles = useMemo(() => {
    const q = styleSearch.trim().toLowerCase();
    if (!q) return INITIAL_POS_STYLES;
    return INITIAL_POS_STYLES.filter(
      (s) => s.styleCode.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [styleSearch]);

  const quickRetailTiles = useMemo(() => variants.slice(0, 8), [variants]);

  return (
    <div className="space-y-4 pb-20">
      {/* Unified POS Header & Shortcut Ribbon */}
      <GlassCard windowDots title="Unified POS (Retail & Wholesale) · NBR Mushak 6.3 & CORE-10 GL">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setBottomTab('POS_TERMINAL');
                setMode('RETAIL');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'RETAIL' && bottomTab === 'POS_TERMINAL'
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Barcode className="h-4 w-4" />
              Retail Barcode POS (SR-RETAIL)
            </button>
            <button
              type="button"
              onClick={() => {
                setBottomTab('POS_TERMINAL');
                setMode('WHOLESALE');
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                mode === 'WHOLESALE' && bottomTab === 'POS_TERMINAL'
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Layers className="h-4 w-4" />
              Wholesale / Dealership Matrix (WH-BULK)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <Keyboard className="h-3.5 w-3.5 text-slate-400" />
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F1</span> Search
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F2</span> Mode
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F3</span> Customer
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F4</span> Disc
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F6</span> Pay
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F8</span> Post
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-semibold text-slate-700">F9</span> Print
          </div>
        </div>
      </GlassCard>

      {/* TAB 1: POS TERMINAL */}
      {bottomTab === 'POS_TERMINAL' && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* LEFT WORKSPACE (7 cols): Retail HID Scanner + Quick Tiles OR Wholesale Ratio Matrix */}
          <div className="space-y-4 xl:col-span-7">
            {mode === 'RETAIL' ? (
              <GlassCard className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1d1d1f]">
                      USB HID Barcode Terminal (MRP · VAT-Inclusive Back-Calculation)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Scan any EAN-13 barcode or SKU for instant 1 PCS cart addition from SR-RETAIL.
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    HID Listener Active
                  </span>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addRetailBarcodeToCart(barcodeQuery);
                  }}
                  className="flex flex-col gap-2 sm:flex-row"
                >
                  <div className="relative flex-1">
                    <Barcode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0071e3]" />
                    <input
                      ref={barcodeInputRef}
                      type="text"
                      value={barcodeQuery}
                      onChange={(e) => setBarcodeQuery(e.target.value)}
                      placeholder="Scan barcode (e.g., 894120001004) or enter SKU (FF-POLO-009-NAV-L) [F1]"
                      className="erp-input pl-9 font-mono"
                    />
                  </div>
                  <button type="submit" className="erp-btn-primary shrink-0">
                    Add 1 PCS
                  </button>
                </form>

                <div>
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Quick-Tap Retail Showroom Tiles (SR-RETAIL)
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {quickRetailTiles.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => addRetailBarcodeToCart(v.barcode)}
                        className="rounded-2xl border border-slate-200/80 bg-white p-3 text-left transition hover:border-[#0071e3] hover:shadow-sm"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-mono text-[10px] font-bold text-[#0071e3]">
                            {v.styleCode}
                          </span>
                          <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
                            {v.stockRetail} PCS
                          </span>
                        </div>
                        <div className="mt-1 truncate text-xs font-semibold text-[#1d1d1f]">
                          {v.color} · {v.size}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[11px]">
                          <span className="font-mono text-[10px] text-slate-400">{v.barcode.slice(-6)}</span>
                          <span className="font-bold tabular-nums text-[#1d1d1f]">
                            {formatMoney(v.mrp, currency, fxRateUsdBdt)}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </GlassCard>
            ) : (
              <GlassCard className="p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[#1d1d1f]">
                      Wholesale &amp; Dealership Style Matrix (1:2:3:3:2:1 Ratio · WH-BULK)
                    </h3>
                    <p className="text-xs text-slate-500">
                      Search parent style code, auto-fill ratio packs, and edit Color × Size PCS directly.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPriceTier('WHOLESALE')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        priceTier === 'WHOLESALE'
                          ? 'bg-[#0071e3] text-white'
                          : 'border border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      Wholesale Tier
                    </button>
                    <button
                      type="button"
                      onClick={() => setPriceTier('DEALER')}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        priceTier === 'DEALER'
                          ? 'bg-[#0071e3] text-white'
                          : 'border border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      Dealer Tier
                    </button>
                  </div>
                </div>

                {/* Parent style_code Search & Pack Multiplier */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Search Parent Style Code [F1]
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        ref={styleSearchRef}
                        type="text"
                        value={styleSearch}
                        onChange={(e) => setStyleSearch(e.target.value)}
                        placeholder="e.g., FF-POLO-009"
                        className="erp-input pl-9 font-mono"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-4">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Select Style ({filteredStyles.length})
                    </label>
                    <select
                      value={selectedStyleCode}
                      onChange={(e) => setSelectedStyleCode(e.target.value)}
                      className="erp-input"
                    >
                      {filteredStyles.map((s) => (
                        <option key={s.styleCode} value={s.styleCode}>
                          {s.styleCode} — {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Ratio Packs (×12 PCS)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={packMultiplier}
                      onChange={(e) => setPackMultiplier(Math.max(1, Number(e.target.value) || 1))}
                      className="erp-input tabular-nums"
                    />
                  </div>
                </div>

                {/* Editable Color x Size Matrix */}
                <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                  <table className="w-full min-w-[560px] text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-3 py-2">Color</th>
                        {STANDARD_SIZES.map((sz) => (
                          <th key={sz} className="px-2 py-2 text-center">
                            {sz} ({activeStyle.defaultRatio[sz]})
                          </th>
                        ))}
                        <th className="px-3 py-2 text-right">Row PCS</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeStyle.colors.map((color) => {
                        const rowTotal = STANDARD_SIZES.reduce(
                          (sum, sz) => sum + (matrix[color]?.[sz] || 0),
                          0
                        );
                        return (
                          <tr key={color}>
                            <td className="px-3 py-2 font-semibold text-[#1d1d1f]">{color}</td>
                            {STANDARD_SIZES.map((sz) => {
                              const variant = variants.find(
                                (v) =>
                                  v.styleCode === activeStyle.styleCode &&
                                  v.color === color &&
                                  v.size === sz
                              );
                              const cellVal = matrix[color]?.[sz] ?? 0;
                              const overStock = variant ? cellVal > variant.stockBulk : false;
                              return (
                                <td key={sz} className="px-1.5 py-2 text-center">
                                  <input
                                    type="number"
                                    min={0}
                                    value={cellVal}
                                    onChange={(e) => {
                                      const val = Math.max(0, Number(e.target.value) || 0);
                                      setMatrix((prev) => ({
                                        ...prev,
                                        [color]: {
                                          ...(prev[color] || { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 }),
                                          [sz]: val,
                                        },
                                      }));
                                    }}
                                    className={`w-14 rounded-lg border px-1.5 py-1 text-center font-semibold tabular-nums ${
                                      overStock
                                        ? 'border-rose-400 bg-rose-50 text-rose-700'
                                        : 'border-slate-200 bg-slate-50 text-[#1d1d1f]'
                                    }`}
                                  />
                                  <div className="mt-0.5 text-[10px] tabular-nums text-slate-400">
                                    Blk: {variant?.stockBulk ?? 0}
                                  </div>
                                </td>
                              );
                            })}
                            <td className="px-3 py-2 text-right font-bold tabular-nums text-[#0071e3]">
                              {rowTotal}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-600 tabular-nums">
                    Active Tier Rate:{' '}
                    <strong className="text-[#1d1d1f]">
                      {formatMoney(
                        priceTier === 'DEALER' ? activeStyle.dealerPrice : activeStyle.wholesalePrice,
                        currency,
                        fxRateUsdBdt
                      )}{' '}
                      / PCS
                    </strong>{' '}
                    (+7.5% Mushak 6.3 VAT)
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => applyRatioAutoFill(selectedStyleCode, packMultiplier)}
                      className="erp-btn-secondary py-1.5 text-xs"
                    >
                      Reset 1:2:3:3:2:1 Ratio
                    </button>
                    <button
                      type="button"
                      onClick={addWholesaleMatrixToCart}
                      className="erp-btn-primary py-1.5 text-xs"
                    >
                      Add Matrix to Order Cart
                    </button>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* Quick Access Recent Posted Invoices Strip */}
            <GlassCard className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Recent Posted Invoices (Click any row to open Sale Details &amp; Audit Modal)
                </h3>
                <button
                  type="button"
                  onClick={() => setBottomTab('SALES_HISTORY')}
                  className="text-xs font-semibold text-[#0071e3] hover:underline"
                >
                  View Full Register →
                </button>
              </div>
              <div className="mt-2.5 overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Invoice #</th>
                      <th className="px-3 py-2">Customer &amp; BIN</th>
                      <th className="px-3 py-2 text-right">Qty</th>
                      <th className="px-3 py-2 text-right">Net Payable</th>
                      <th className="px-3 py-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sales.slice(0, 4).map((s) => (
                      <tr
                        key={s.id}
                        onClick={() => setActiveSaleId(s.id)}
                        className="cursor-pointer transition hover:bg-blue-50/60"
                      >
                        <td className="px-3 py-2 font-mono font-bold text-[#0071e3]">
                          #{s.invoiceNo}
                        </td>
                        <td className="px-3 py-2">
                          <div className="font-semibold text-[#1d1d1f]">{s.customer.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">
                            BIN: {s.customer.bin13}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-semibold tabular-nums">
                          {s.totalQtyPcs} PCS
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums text-[#1d1d1f]">
                          {formatMoney(s.netPayable, currency, fxRateUsdBdt)}
                        </td>
                        <td className="px-3 py-2 text-center">
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          </div>

          {/* RIGHT CHECKOUT PANEL (5 cols): Customer/BIN + Cart + Split Payment */}
          <div className="space-y-4 xl:col-span-5">
            <GlassCard className="p-4 space-y-4">
              {/* Customer & 13-Digit BIN Validation */}
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Customer / Dealer [F3]
                  </label>
                  <select
                    ref={customerSelectRef}
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="erp-input"
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} — {c.name} ({c.type})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-600">
                    <span>13-Digit NBR BIN</span>
                    <span
                      className={`text-[10px] font-bold ${
                        binValid ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {binValid ? 'Valid 13-Digit' : 'Invalid BIN'}
                    </span>
                  </label>
                  <input
                    type="text"
                    maxLength={13}
                    value={binOverride}
                    onChange={(e) => setBinOverride(e.target.value.replace(/\D/g, ''))}
                    className={`erp-input font-mono ${
                      !binValid ? 'border-rose-400 ring-1 ring-rose-300' : ''
                    }`}
                  />
                </div>
              </div>

              {mode === 'WHOLESALE' && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-3 py-2 text-xs">
                  <span className="font-semibold text-[#0071e3]">
                    Dealer Credit Limit: {formatMoney(selectedCustomer.creditLimit, currency, fxRateUsdBdt)}
                  </span>
                  <span className="font-bold tabular-nums text-emerald-700">
                    Available: {formatMoney(availableCustomerCredit, currency, fxRateUsdBdt)}
                  </span>
                </div>
              )}

              {/* Active Cart Lines */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#1d1d1f]">
                    <ShoppingCart className="h-3.5 w-3.5 text-[#0071e3]" />
                    Active Cart ({cartSummary.totalPcs} PCS)
                  </div>
                  {cart.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setCart([])}
                      className="text-[11px] font-semibold text-rose-600 hover:underline"
                    >
                      Clear Cart
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Cart is empty. Scan a barcode [F1] or add a Wholesale matrix to begin checkout.
                  </div>
                ) : (
                  <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
                    {cart.map((line) => (
                      <div key={line.id} className="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-mono font-semibold text-[#1d1d1f]">
                            {line.sku}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {line.variantLabel} ·{' '}
                            <span className="font-semibold text-slate-600">{line.sourceLocation}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={1}
                            value={line.qty}
                            onChange={(e) => {
                              const nextQ = Math.max(1, Number(e.target.value) || 1);
                              setCart((prev) =>
                                prev.map((c) => (c.id === line.id ? { ...c, qty: nextQ } : c))
                              );
                            }}
                            className="w-14 rounded-lg border border-slate-200 px-1.5 py-1 text-center font-semibold tabular-nums"
                          />
                          <div className="w-20 text-right font-bold tabular-nums text-[#1d1d1f]">
                            {formatMoney(line.unitPrice * line.qty, currency, fxRateUsdBdt)}
                          </div>
                          <button
                            type="button"
                            onClick={() => setCart((prev) => prev.filter((c) => c.id !== line.id))}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            aria-label="Remove line"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Totals & Order Discount [F4] */}
              <div className="space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Gross Subtotal</span>
                  <span className="font-semibold tabular-nums">
                    {formatMoney(cartSummary.grossAmount, currency, fxRateUsdBdt)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Order Discount [F4] (USD base)</span>
                  <input
                    ref={discountInputRef}
                    type="number"
                    min={0}
                    step="0.5"
                    value={orderDiscount}
                    onChange={(e) => setOrderDiscount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-2 py-1 text-right font-semibold tabular-nums"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    VAT (Mushak 6.3 · {mode === 'RETAIL' ? 'Back-Calculated' : '+7.5%'})
                  </span>
                  <span className="font-semibold tabular-nums text-indigo-600">
                    {formatMoney(cartSummary.vatAmount, currency, fxRateUsdBdt)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#0071e3]">
                  <span>Net Payable</span>
                  <span className="tabular-nums">
                    {formatMoney(cartSummary.netPayable, currency, fxRateUsdBdt)}
                  </span>
                </div>
              </div>

              {/* Split Payment Panel [F6] */}
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#1d1d1f]">
                    Split Payment Settlement [F6]
                  </span>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      Math.abs(cartSummary.balanceRemaining) < 0.01
                        ? 'text-emerald-600'
                        : 'text-amber-600'
                    }`}
                  >
                    Due: {formatMoney(cartSummary.balanceRemaining, currency, fxRateUsdBdt)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="mb-0.5 flex justify-between">
                      <span className="font-semibold text-slate-600">Cash</span>
                      <button
                        type="button"
                        onClick={() => fillRemainingInto('cashPaid')}
                        className="text-[10px] font-semibold text-[#0071e3] hover:underline"
                      >
                        Exact
                      </button>
                    </div>
                    <input
                      ref={cashInputRef}
                      type="number"
                      min={0}
                      step="0.01"
                      value={payments.cashPaid}
                      onChange={(e) =>
                        setPayments((p) => ({ ...p, cashPaid: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="erp-input py-1.5 tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="mb-0.5 flex justify-between">
                      <span className="font-semibold text-slate-600">Bank / Card</span>
                      <button
                        type="button"
                        onClick={() => fillRemainingInto('cardPaid')}
                        className="text-[10px] font-semibold text-[#0071e3] hover:underline"
                      >
                        Exact
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={payments.cardPaid}
                      onChange={(e) =>
                        setPayments((p) => ({ ...p, cardPaid: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="erp-input py-1.5 tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="mb-0.5 flex justify-between">
                      <span className="font-semibold text-slate-600">MFS ({payments.mfsProvider})</span>
                      <button
                        type="button"
                        onClick={() => fillRemainingInto('mfsPaid')}
                        className="text-[10px] font-semibold text-[#0071e3] hover:underline"
                      >
                        Exact
                      </button>
                    </div>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={payments.mfsPaid}
                      onChange={(e) =>
                        setPayments((p) => ({ ...p, mfsPaid: Math.max(0, Number(e.target.value) || 0) }))
                      }
                      className="erp-input py-1.5 tabular-nums"
                    />
                  </div>

                  <div>
                    <div className="mb-0.5 flex justify-between">
                      <span className="font-semibold text-slate-600">
                        {mode === 'WHOLESALE' ? 'On-Account Credit' : 'Store Credit'}
                      </span>
                      {mode === 'WHOLESALE' && (
                        <button
                          type="button"
                          onClick={() => fillRemainingInto('onAccountCredit')}
                          className="text-[10px] font-semibold text-[#0071e3] hover:underline"
                        >
                          Exact
                        </button>
                      )}
                    </div>
                    {mode === 'WHOLESALE' ? (
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={payments.onAccountCredit}
                        onChange={(e) =>
                          setPayments((p) => ({
                            ...p,
                            onAccountCredit: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="erp-input py-1.5 tabular-nums"
                      />
                    ) : (
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={payments.storeCreditPaid}
                        onChange={(e) =>
                          setPayments((p) => ({
                            ...p,
                            storeCreditPaid: Math.max(0, Number(e.target.value) || 0),
                          }))
                        }
                        className="erp-input py-1.5 tabular-nums"
                      />
                    )}
                  </div>
                </div>

                {/* Optional TxID / TrxID fields */}
                {(payments.cardPaid > 0 || payments.mfsPaid > 0) && (
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input
                      type="text"
                      value={payments.cardTxId}
                      onChange={(e) => setPayments((p) => ({ ...p, cardTxId: e.target.value }))}
                      placeholder="Card Auth TxID"
                      className="erp-input py-1.5 font-mono text-xs"
                    />
                    <input
                      type="text"
                      value={payments.mfsTrxId}
                      onChange={(e) => setPayments((p) => ({ ...p, mfsTrxId: e.target.value }))}
                      placeholder="MFS TrxID (bKash/Nagad)"
                      className="erp-input py-1.5 font-mono text-xs"
                    />
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleCompleteSale}
                  className="erp-btn-primary w-full justify-center py-2.5 text-sm"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Post Mushak 6.3 Invoice &amp; CORE-10 GL [F8]
                </button>
              </div>
            </GlassCard>
          </div>
        </div>
      )}

      {/* TAB 2: SALES HISTORY & MUSHAK 6.3 */}
      {bottomTab === 'SALES_HISTORY' && (
        <GlassCard
          windowDots
          title="Sales History & Immutable NBR Mushak 6.3 Register"
          subtitle="Click any invoice row to inspect Line Breakdown, Split Payments, Mushak 6.7 Returns, and CORE-10 Balanced GL"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3.5 py-2.5">Invoice #</th>
                  <th className="px-3 py-2.5">Mushak 6.3 Ref</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Mode</th>
                  <th className="px-3 py-2.5">Customer &amp; 13-Digit BIN</th>
                  <th className="px-3 py-2.5 text-right">Qty (PCS)</th>
                  <th className="px-3 py-2.5 text-right">VAT</th>
                  <th className="px-3 py-2.5 text-right">Net Payable</th>
                  <th className="px-3.5 py-2.5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sales.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => setActiveSaleId(s.id)}
                    className="cursor-pointer transition hover:bg-blue-50/60"
                  >
                    <td className="px-3.5 py-2.5 font-mono font-bold text-[#0071e3]">
                      #{s.invoiceNo}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-slate-600">{s.mushak63No}</td>
                    <td className="px-3 py-2.5 tabular-nums text-slate-500">{s.date}</td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                        {s.mode}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#1d1d1f]">{s.customer.name}</div>
                      <div className="font-mono text-[10px] text-slate-400">
                        BIN: {s.customer.bin13}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                      {s.totalQtyPcs}
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-indigo-600">
                      {formatMoney(s.vatAmount, currency, fxRateUsdBdt)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-bold tabular-nums text-[#1d1d1f]">
                      {formatMoney(s.netPayable, currency, fxRateUsdBdt)}
                    </td>
                    <td className="px-3.5 py-2.5 text-center">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                        {s.status} [APPROVED]
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB 3: STOCK LEDGER (WH-BULK vs SR-RETAIL + INTERNAL TRANSFER) */}
      {bottomTab === 'STOCK_LEDGER' && (
        <div className="space-y-4">
          <GlassCard windowDots title="Internal Stock Transfer Challan (WH-BULK ↔ SR-RETAIL)">
            <form onSubmit={handleInternalTransfer} className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Product Variant SKU
                </label>
                <select
                  value={transferVariantId}
                  onChange={(e) => setTransferVariantId(e.target.value)}
                  className="erp-input"
                >
                  {variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.sku} ({v.color}/{v.size}) — Bulk: {v.stockBulk} | Retail: {v.stockRetail}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-3">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Direction</label>
                <select
                  value={transferDir}
                  onChange={(e) =>
                    setTransferDir(e.target.value as 'BULK_TO_RETAIL' | 'RETAIL_TO_BULK')
                  }
                  className="erp-input"
                >
                  <option value="BULK_TO_RETAIL">WH-BULK → SR-RETAIL</option>
                  <option value="RETAIL_TO_BULK">SR-RETAIL → WH-BULK</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-600">Qty (PCS)</label>
                <input
                  type="number"
                  min={1}
                  value={transferQty}
                  onChange={(e) => setTransferQty(Math.max(1, Number(e.target.value) || 1))}
                  className="erp-input tabular-nums"
                />
              </div>
              <div className="flex items-end sm:col-span-2">
                <button type="submit" className="erp-btn-primary w-full justify-center">
                  <ArrowLeftRight className="h-4 w-4" />
                  Transfer
                </button>
              </div>
            </form>
          </GlassCard>

          <GlassCard windowDots title="Live Isolated Stock Movement Ledger (Base UoM: PCS)">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Timestamp</th>
                    <th className="px-3 py-2">Ref #</th>
                    <th className="px-3 py-2">SKU</th>
                    <th className="px-3 py-2">Location</th>
                    <th className="px-3 py-2">Movement</th>
                    <th className="px-3 py-2 text-right">Qty Change</th>
                    <th className="px-3 py-2 text-right">Balance After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stockLedger.map((row) => (
                    <tr key={row.id}>
                      <td className="px-3 py-2 tabular-nums text-slate-500">{row.timestamp}</td>
                      <td className="px-3 py-2 font-mono font-semibold text-[#0071e3]">
                        {row.refNo}
                      </td>
                      <td className="px-3 py-2 font-mono font-semibold text-[#1d1d1f]">
                        {row.sku}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            row.location === 'WH-BULK'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-blue-50 text-[#0071e3]'
                          }`}
                        >
                          {row.location}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{row.movementType}</td>
                      <td
                        className={`px-3 py-2 text-right font-bold tabular-nums ${
                          row.qtyChange >= 0 ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {row.qtyChange > 0 ? `+${row.qtyChange}` : row.qtyChange} PCS
                      </td>
                      <td className="px-3 py-2 text-right font-semibold tabular-nums text-[#1d1d1f]">
                        {row.balanceAfter} PCS
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </div>
      )}

      {/* TAB 4: CUSTOMER AR LEDGER */}
      {bottomTab === 'CUSTOMER_AR' && (
        <GlassCard windowDots title="Customer & Dealer Accounts Receivable (AR) Ledger">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Code</th>
                  <th className="px-3 py-2.5">Customer / Dealer Name</th>
                  <th className="px-3 py-2.5">13-Digit NBR BIN</th>
                  <th className="px-3 py-2.5 text-right">Credit Limit</th>
                  <th className="px-3 py-2.5 text-right">Outstanding AR</th>
                  <th className="px-3 py-2.5 text-right">Available Credit</th>
                  <th className="px-3 py-2.5 text-right">Store Credit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => {
                  const avail = Math.max(0, round2(c.creditLimit - c.creditUsed));
                  return (
                    <tr key={c.id}>
                      <td className="px-3 py-2.5 font-mono font-bold text-[#0071e3]">{c.code}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#1d1d1f]">{c.name}</div>
                        <div className="text-[11px] text-slate-400">{c.branch}</div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-700">{c.bin13}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums">
                        {formatMoney(c.creditLimit, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-amber-700">
                        {formatMoney(c.creditUsed, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-emerald-700">
                        {formatMoney(avail, currency, fxRateUsdBdt)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700">
                        {formatMoney(c.storeCreditBalance, currency, fxRateUsdBdt)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      )}

      {/* TAB 5: SHIFT Z-REPORT */}
      {bottomTab === 'SHIFT_Z_REPORT' && (
        <GlassCard
          windowDots
          title={`Shift Z-Report & Drawer Reconciliation — ${shiftZ.shiftId}`}
          subtitle={`${shiftZ.branch} · Cashier: ${shiftZ.cashier} · Opened: ${shiftZ.openedAt}`}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-semibold uppercase text-slate-400">Invoices Posted</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-[#1d1d1f]">
                {shiftZ.invoiceCount} ({shiftZ.retailCount}R / {shiftZ.wholesaleCount}W)
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-semibold uppercase text-slate-400">Net Sales</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-[#0071e3]">
                {formatMoney(shiftZ.netSales, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-[11px] font-semibold uppercase text-slate-400">Mushak 6.3 VAT</div>
              <div className="mt-1 text-lg font-bold tabular-nums text-indigo-600">
                {formatMoney(shiftZ.vatMushak63Total, currency, fxRateUsdBdt)}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
              <div className="text-[11px] font-semibold uppercase text-emerald-700">
                Expected Drawer Cash
              </div>
              <div className="mt-1 text-lg font-bold tabular-nums text-emerald-800">
                {formatMoney(shiftZ.expectedDrawerCash, currency, fxRateUsdBdt)}
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="font-bold uppercase tracking-wide text-slate-500">
                Tender Channel Reconciliation
              </div>
              <div className="flex justify-between">
                <span>Opening Cash Float</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(shiftZ.openingFloat, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Cash Collected</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(shiftZ.cashCollected, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Bank / Card Settlement</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(shiftZ.cardCollected, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>MFS (bKash / Nagad / Rocket)</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(shiftZ.mfsCollected, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>On-Account Credit / AR Posted</span>
                <span className="font-semibold tabular-nums text-amber-700">
                  {formatMoney(shiftZ.onAccountCredit, currency, fxRateUsdBdt)}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="font-bold uppercase tracking-wide text-slate-500">
                NBR Tax &amp; Adjustment Summary
              </div>
              <div className="flex justify-between">
                <span>Total Units Sold</span>
                <span className="font-semibold tabular-nums">{shiftZ.totalPcsSold} PCS</span>
              </div>
              <div className="flex justify-between">
                <span>Gross Sales Value</span>
                <span className="font-semibold tabular-nums">
                  {formatMoney(shiftZ.grossSales, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Discounts Granted</span>
                <span className="font-semibold tabular-nums text-amber-600">
                  -{formatMoney(shiftZ.totalDiscount, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Mushak 6.7 Credit Notes Issued</span>
                <span className="font-semibold tabular-nums text-rose-600">
                  {formatMoney(shiftZ.mushak67ReturnsTotal, currency, fxRateUsdBdt)}
                </span>
              </div>
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    showToast(`Printing Shift Z-Report (${shiftZ.shiftId}) on 80mm Thermal Roll.`, 'success');
                    window.print();
                  }}
                  className="erp-btn-primary py-1.5 text-xs"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Shift Z-Report
                </button>
              </div>
            </div>
          </div>
        </GlassCard>
      )}

      {/* STICKY BOTTOM NAVIGATION TABS (5 TABS) */}
      <nav
        aria-label="Unified POS Navigation"
        className="fixed bottom-3 left-1/2 z-30 flex w-[calc(100%-1.5rem)] max-w-4xl -translate-x-1/2 items-center justify-between gap-1 overflow-x-auto rounded-2xl border border-white/80 bg-white/90 p-1.5 shadow-xl backdrop-blur-2xl"
      >
        {(
          [
            { id: 'POS_TERMINAL', label: 'POS Terminal', icon: CreditCard },
            { id: 'SALES_HISTORY', label: 'Sales History & Mushak 6.3', icon: FileCheck2 },
            { id: 'STOCK_LEDGER', label: 'Stock Ledger', icon: Package },
            { id: 'CUSTOMER_AR', label: 'Customer AR Ledger', icon: Users },
            { id: 'SHIFT_Z_REPORT', label: 'Shift Z-Report', icon: ClipboardList },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const isActive = bottomTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setBottomTab(tab.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-[#0071e3] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#1d1d1f]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* CLICKABLE SALE DETAILS & TRANSACTION AUDIT MODAL */}
      <SaleDetailsAuditModal
        sale={activeSale}
        onClose={() => setActiveSaleId(null)}
        onIssueAdjustment={handleIssueAdjustment}
      />
    </div>
  );
};
