import { ApprovalStatus, GlVoucher, GlVoucherLine } from '../types/erp';

export interface GlValidationResult {
  valid: boolean;
  totalDebit: number;
  totalCredit: number;
  diff: number;
  error?: string;
}

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export function computeVoucherTotals(lines: Array<{ debit_amount: number; credit_amount: number }>): {
  totalDebit: number;
  totalCredit: number;
  diff: number;
} {
  const totalDebit = round2(lines.reduce((sum, l) => sum + Number(l.debit_amount || 0), 0));
  const totalCredit = round2(lines.reduce((sum, l) => sum + Number(l.credit_amount || 0), 0));
  const diff = round2(totalDebit - totalCredit);
  return { totalDebit, totalCredit, diff };
}

export function validateGlVoucherForTransition(
  voucher: Pick<GlVoucher, 'voucher_no' | 'status' | 'lines' | 'total_debit' | 'total_credit'>,
  nextStatus: ApprovalStatus
): GlValidationResult {
  const { totalDebit, totalCredit, diff } =
    voucher.lines && voucher.lines.length > 0
      ? computeVoucherTotals(voucher.lines)
      : {
          totalDebit: round2(voucher.total_debit),
          totalCredit: round2(voucher.total_credit),
          diff: round2(voucher.total_debit - voucher.total_credit),
        };

  if (voucher.status === 'POSTED') {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      diff,
      error: `Posted voucher ${voucher.voucher_no} is immutable and cannot be modified or transitioned.`,
    };
  }

  const allowedTransitions: Record<ApprovalStatus, ApprovalStatus[]> = {
    DRAFT: ['CHECKED', 'REJECTED'],
    CHECKED: ['APPROVED', 'REJECTED', 'DRAFT'],
    APPROVED: ['POSTED', 'REJECTED'],
    POSTED: [],
    REJECTED: ['DRAFT'],
  };

  if (!allowedTransitions[voucher.status].includes(nextStatus)) {
    return {
      valid: false,
      totalDebit,
      totalCredit,
      diff,
      error: `Invalid Maker-Checker transition from ${voucher.status} to ${nextStatus}.`,
    };
  }

  if (nextStatus === 'CHECKED' || nextStatus === 'APPROVED' || nextStatus === 'POSTED') {
    if (totalDebit <= 0) {
      return {
        valid: false,
        totalDebit,
        totalCredit,
        diff,
        error: `Accounting integrity error on ${voucher.voucher_no}: total_debit must be greater than 0 before leaving DRAFT.`,
      };
    }

    if (Math.abs(diff) > 0.001 || totalDebit !== totalCredit) {
      return {
        valid: false,
        totalDebit,
        totalCredit,
        diff,
        error: `Unbalanced GL voucher ${voucher.voucher_no}: Total Debit ($${totalDebit.toFixed(2)}) must equal Total Credit ($${totalCredit.toFixed(2)}). Difference: $${diff.toFixed(2)}.`,
      };
    }
  }

  return { valid: true, totalDebit, totalCredit, diff };
}

export function validateGlLines(
  lines: Array<Pick<GlVoucherLine, 'debit_amount' | 'credit_amount'>>
): string | null {
  if (!lines.length) {
    return 'A GL voucher must contain at least one accounting line.';
  }
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.debit_amount < 0 || line.credit_amount < 0) {
      return `Line ${i + 1}: debit and credit amounts must be non-negative.`;
    }
    if (line.debit_amount > 0 && line.credit_amount > 0) {
      return `Line ${i + 1}: a single GL line cannot have both debit and credit values.`;
    }
    if (line.debit_amount === 0 && line.credit_amount === 0) {
      return `Line ${i + 1}: either debit_amount or credit_amount must be greater than 0.`;
    }
  }
  return null;
}
