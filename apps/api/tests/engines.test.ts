import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeVoucherTotals,
  validateGlLines,
  validateGlVoucherForTransition,
} from '../src/services/glEngine';
import { calculateBdRmgPayroll } from '../src/services/payrollEngine';
import { computeHourlyProductionMetrics } from '../src/services/productionEngine';
import { HrLabourPolicy } from '../src/types/erp';

const BD_2023_POLICY: HrLabourPolicy = {
  id: '60000000-0000-0000-0000-000000000001',
  policy_code: 'BD_RMG_2023',
  policy_name: 'Bangladesh RMG Minimum Wage Gazette 2023 (Current Default)',
  gazette_year: 2023,
  basic_salary_bdt: 6700,
  house_rent_pct: 50,
  house_rent_bdt: 3350,
  medical_allowance_bdt: 750,
  conveyance_bdt: 450,
  food_allowance_bdt: 1250,
  statutory_min_gross_bdt: 12500,
  ot_divisor_hours: 208,
  ot_multiplier: 2,
  attendance_bonus_bdt: 1000,
  maternity_leave_days: 120,
  maternity_pre_days: 60,
  maternity_post_days: 60,
  is_default: true,
};

describe('ENTERPRISE LTD. ERP — Core Domain Engines Verification', () => {
  it('enforces CORE-10 GL double-entry balance and Maker-Checker immutability', () => {
    const totals = computeVoucherTotals([
      { debit_amount: 245000, credit_amount: 0 },
      { debit_amount: 0, credit_amount: 245000 },
    ]);
    assert.equal(totals.totalDebit, 245000);
    assert.equal(totals.totalCredit, 245000);
    assert.equal(totals.diff, 0);

    // Unbalanced voucher must be rejected when transitioning out of DRAFT
    const unbalancedCheck = validateGlVoucherForTransition(
      {
        voucher_no: 'JV-2026-UNBAL',
        status: 'DRAFT',
        total_debit: 5000,
        total_credit: 4500,
        lines: [],
      },
      'CHECKED'
    );
    assert.equal(unbalancedCheck.valid, false);

    // Balanced voucher passes DRAFT -> CHECKED
    const balancedCheck = validateGlVoucherForTransition(
      {
        voucher_no: 'JV-2026-11402',
        status: 'DRAFT',
        total_debit: 245000,
        total_credit: 245000,
        lines: [],
      },
      'CHECKED'
    );
    assert.equal(balancedCheck.valid, true);

    // POSTED voucher is immutable
    const postedCheck = validateGlVoucherForTransition(
      {
        voucher_no: 'JV-2026-11402',
        status: 'POSTED',
        total_debit: 245000,
        total_credit: 245000,
        lines: [],
      },
      'REJECTED'
    );
    assert.equal(postedCheck.valid, false);

    // Single line cannot have both DR and CR
    assert.ok(validateGlLines([{ debit_amount: 100, credit_amount: 100 }]));
  });

  it('calculates Bangladesh RMG 2023 Gazette payroll accurately', () => {
    const result = calculateBdRmgPayroll({
      policy: BD_2023_POLICY,
      otHours: 20,
      eligibleForAttendanceBonus: true,
    });
    assert.equal(result.basicBdt, 6700);
    assert.equal(result.houseRentBdt, 3350);
    assert.equal(result.medicalBdt, 750);
    assert.equal(result.conveyanceBdt, 450);
    assert.equal(result.foodBdt, 1250);
    assert.equal(result.grossBdt, 12500);
    assert.equal(result.meetsStatutoryMinimum, true);
    assert.equal(result.attendanceBonusBdt, 1000);
    assert.equal(result.maternityLeaveDays, 120);
    const expectedOt = Number(((6700 / 208) * 2 * 20).toFixed(2));
    assert.equal(result.otPayBdt, expectedOt);
    assert.equal(result.netPayableBdt, Number((12500 + expectedOt + 1000).toFixed(2)));
  });

  it('computes 9-section live production SMV efficiency and GREEN/AMBER/RED alerts', () => {
    const green = computeHourlyProductionMetrics({
      attendance_status: 'PRESENT',
      hourly_target: 120,
      h1: 118, h2: 122, h3: 115, h4: 120, h5: 116, h6: 119, h7: 121, h8: 114,
    });
    assert.equal(green.total_output, 945);
    assert.equal(green.alert_level, 'GREEN');

    const amber = computeHourlyProductionMetrics({
      attendance_status: 'PRESENT',
      hourly_target: 85,
      h1: 72, h2: 70, h3: 68, h4: 74, h5: 69, h6: 71, h7: 68, h8: 70,
    });
    assert.equal(amber.alert_level, 'AMBER');

    const red = computeHourlyProductionMetrics({
      attendance_status: 'INACTIVE',
      hourly_target: 45,
      h1: 42, h2: 40, h3: 12, h4: 0, h5: 38, h6: 41, h7: 40, h8: 39,
    });
    assert.equal(red.alert_level, 'RED');

    const leave = computeHourlyProductionMetrics({
      attendance_status: 'LEAVE',
      hourly_target: 150,
      h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0, h7: 0, h8: 0,
    });
    assert.equal(leave.total_output, 0);
    assert.equal(leave.alert_level, 'AMBER');
  });
});
