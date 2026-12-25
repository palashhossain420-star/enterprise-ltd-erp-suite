import { EfficiencyAlertLevel, WorkerAttendanceStatus } from '../types/erp';

export interface HourlyMetricsInput {
  attendance_status: WorkerAttendanceStatus;
  hourly_target: number;
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
  h7: number;
  h8: number;
}

export interface HourlyMetricsResult {
  total_output: number;
  efficiency_pct: number;
  alert_level: EfficiencyAlertLevel;
}

const round2 = (value: number): number => Math.round((value + Number.EPSILON) * 100) / 100;

export function computeHourlyProductionMetrics(input: HourlyMetricsInput): HourlyMetricsResult {
  const total_output = round2(
    Number(input.h1 || 0) +
      Number(input.h2 || 0) +
      Number(input.h3 || 0) +
      Number(input.h4 || 0) +
      Number(input.h5 || 0) +
      Number(input.h6 || 0) +
      Number(input.h7 || 0) +
      Number(input.h8 || 0)
  );

  if (input.attendance_status === 'ABSENT' || input.attendance_status === 'LEAVE') {
    return {
      total_output: 0,
      efficiency_pct: 0,
      alert_level: 'AMBER',
    };
  }

  const shiftTarget = Math.max(Number(input.hourly_target || 1) * 8, 1);
  const efficiency_pct = round2((total_output / shiftTarget) * 100);

  let alert_level: EfficiencyAlertLevel = 'RED';
  if (efficiency_pct >= 90) {
    alert_level = 'GREEN';
  } else if (efficiency_pct >= 75) {
    alert_level = 'AMBER';
  }

  return {
    total_output,
    efficiency_pct,
    alert_level,
  };
}
