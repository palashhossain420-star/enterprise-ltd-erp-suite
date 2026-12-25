export interface BdPolicyConfig {
  code: 'BD_RMG_2023' | 'BD_RMG_2018';
  label: string;
  gazetteYear: number;
  basicBdt: number;
  houseRentPct: number;
  medicalBdt: number;
  conveyanceBdt: number;
  foodBdt: number;
  statutoryMinGrossBdt: number;
  attendanceBonusBdt: number;
  maternityDays: number;
  maternityPreDays: number;
  maternityPostDays: number;
}

export const BD_RMG_POLICIES: Record<'BD_RMG_2023' | 'BD_RMG_2018', BdPolicyConfig> = {
  BD_RMG_2023: {
    code: 'BD_RMG_2023',
    label: 'Bangladesh RMG 2023 Gazette (Default)',
    gazetteYear: 2023,
    basicBdt: 6700,
    houseRentPct: 50,
    medicalBdt: 750,
    conveyanceBdt: 450,
    foodBdt: 1250,
    statutoryMinGrossBdt: 12500,
    attendanceBonusBdt: 1000,
    maternityDays: 120,
    maternityPreDays: 60,
    maternityPostDays: 60,
  },
  BD_RMG_2018: {
    code: 'BD_RMG_2018',
    label: 'Bangladesh RMG 2018 Gazette (Legacy)',
    gazetteYear: 2018,
    basicBdt: 4100,
    houseRentPct: 40,
    medicalBdt: 600,
    conveyanceBdt: 350,
    foodBdt: 900,
    statutoryMinGrossBdt: 8000,
    attendanceBonusBdt: 500,
    maternityDays: 112,
    maternityPreDays: 56,
    maternityPostDays: 56,
  },
};

export interface PayrollBreakdown {
  basicBdt: number;
  houseRentBdt: number;
  medicalBdt: number;
  conveyanceBdt: number;
  foodBdt: number;
  grossBdt: number;
  otRateBdt: number;
  otPayBdt: number;
  attendanceBonusBdt: number;
  netPayableBdt: number;
  meetsStatutoryMin: boolean;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function computeBdPayroll(params: {
  policy: BdPolicyConfig;
  basicOverride?: number;
  otHours: number;
  includeHouseRent: boolean;
  includeMedical: boolean;
  includeConveyance: boolean;
  includeFood: boolean;
  includeAttendanceBonus: boolean;
}): PayrollBreakdown {
  const basicBdt = r2(params.basicOverride ?? params.policy.basicBdt);
  const houseRentBdt = params.includeHouseRent
    ? r2((basicBdt * params.policy.houseRentPct) / 100)
    : 0;
  const medicalBdt = params.includeMedical ? params.policy.medicalBdt : 0;
  const conveyanceBdt = params.includeConveyance ? params.policy.conveyanceBdt : 0;
  const foodBdt = params.includeFood ? params.policy.foodBdt : 0;
  const grossBdt = r2(basicBdt + houseRentBdt + medicalBdt + conveyanceBdt + foodBdt);
  const otRateBdt = r2((basicBdt / 208) * 2);
  const otPayBdt = r2((basicBdt / 208) * 2 * Math.max(0, params.otHours));
  const attendanceBonusBdt = params.includeAttendanceBonus ? params.policy.attendanceBonusBdt : 0;
  const netPayableBdt = r2(grossBdt + otPayBdt + attendanceBonusBdt);

  return {
    basicBdt,
    houseRentBdt,
    medicalBdt,
    conveyanceBdt,
    foodBdt,
    grossBdt,
    otRateBdt,
    otPayBdt,
    attendanceBonusBdt,
    netPayableBdt,
    meetsStatutoryMin: grossBdt >= params.policy.statutoryMinGrossBdt,
  };
}
