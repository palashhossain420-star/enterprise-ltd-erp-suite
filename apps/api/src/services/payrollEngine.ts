import { HrLabourPolicy } from '../types/erp';

export interface PayrollCalculationInput {
  policy: HrLabourPolicy;
  basicSalaryBdt?: number;
  otHours: number;
  eligibleForAttendanceBonus: boolean;
  includeHouseRent?: boolean;
  includeMedical?: boolean;
  includeConveyance?: boolean;
  includeFood?: boolean;
  deductionsBdt?: number;
}

export interface PayrollCalculationResult {
  policyCode: string;
  gazetteYear: number;
  basicBdt: number;
  houseRentBdt: number;
  medicalBdt: number;
  conveyanceBdt: number;
  foodBdt: number;
  grossBdt: number;
  statutoryMinGrossBdt: number;
  meetsStatutoryMinimum: boolean;
  otHours: number;
  otHourlyRateBdt: number;
  otPayBdt: number;
  attendanceBonusBdt: number;
  deductionsBdt: number;
  netPayableBdt: number;
  maternityLeaveDays: number;
  maternityBreakdown: string;
}

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateBdRmgPayroll(input: PayrollCalculationInput): PayrollCalculationResult {
  const { policy } = input;
  const basicBdt = round2(input.basicSalaryBdt ?? policy.basic_salary_bdt);
  const houseRentBdt =
    input.includeHouseRent === false ? 0 : round2((basicBdt * policy.house_rent_pct) / 100);
  const medicalBdt = input.includeMedical === false ? 0 : round2(policy.medical_allowance_bdt);
  const conveyanceBdt = input.includeConveyance === false ? 0 : round2(policy.conveyance_bdt);
  const foodBdt = input.includeFood === false ? 0 : round2(policy.food_allowance_bdt);

  const grossBdt = round2(basicBdt + houseRentBdt + medicalBdt + conveyanceBdt + foodBdt);
  const otHourlyRateBdt = round2((basicBdt / policy.ot_divisor_hours) * policy.ot_multiplier);
  const otPayBdt = round2(
    (basicBdt / policy.ot_divisor_hours) * policy.ot_multiplier * Math.max(0, input.otHours)
  );
  const attendanceBonusBdt = input.eligibleForAttendanceBonus
    ? round2(policy.attendance_bonus_bdt)
    : 0;
  const deductionsBdt = round2(Math.max(0, input.deductionsBdt ?? 0));
  const netPayableBdt = round2(grossBdt + otPayBdt + attendanceBonusBdt - deductionsBdt);

  return {
    policyCode: policy.policy_code,
    gazetteYear: policy.gazette_year,
    basicBdt,
    houseRentBdt,
    medicalBdt,
    conveyanceBdt,
    foodBdt,
    grossBdt,
    statutoryMinGrossBdt: policy.statutory_min_gross_bdt,
    meetsStatutoryMinimum: grossBdt >= policy.statutory_min_gross_bdt,
    otHours: round2(Math.max(0, input.otHours)),
    otHourlyRateBdt,
    otPayBdt,
    attendanceBonusBdt,
    deductionsBdt,
    netPayableBdt,
    maternityLeaveDays: policy.maternity_leave_days,
    maternityBreakdown: `${policy.maternity_leave_days} days (${policy.maternity_pre_days} pre + ${policy.maternity_post_days} post)`,
  };
}
