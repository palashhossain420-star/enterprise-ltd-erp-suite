import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { computeVoucherTotals } from '../apps/api/src/services/glEngine';
import { calculateBdRmgPayroll } from '../apps/api/src/services/payrollEngine';
import { HrLabourPolicy } from '../apps/api/src/types/erp';

const PORT = Number(process.env.PORT || 8080);
const HTML_PATH = path.resolve(process.cwd(), 'preview/enterprise-erp-suite.html');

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

const SEEDED_VOUCHER_TOTALS = computeVoucherTotals([
  { debit_amount: 245000, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 245000 },
  { debit_amount: 184500, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 184500 },
  { debit_amount: 162400, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 162400 },
  { debit_amount: 150000, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 150000 },
  { debit_amount: 128750, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 128750 },
  { debit_amount: 96200, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 96200 },
  { debit_amount: 84000, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 84000 },
  { debit_amount: 70000, credit_amount: 0 },
  { debit_amount: 0, credit_amount: 70000 },
]);

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);

  if (url.pathname === '/api/v1/health' || url.pathname === '/api/v1/system/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'OK',
        service: 'ENTERPRISE LTD. — Group of Industry ERP Suite',
        runtime: 'bun-http-live',
        modules: 34,
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  if (url.pathname === '/api/v1/system/self-check') {
    const payrollSample = calculateBdRmgPayroll({
      policy: BD_2023_POLICY,
      otHours: 16,
      eligibleForAttendanceBonus: true,
    });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        all_passed: SEEDED_VOUCHER_TOTALS.diff === 0 && payrollSample.grossBdt === 12500,
        gl_verification: SEEDED_VOUCHER_TOTALS,
        bd_2023_payroll_sample: payrollSample,
      })
    );
    return;
  }

  // Serve the full interactive ENTERPRISE LTD. ERP Suite web application
  const html = fs.readFileSync(HTML_PATH, 'utf8');
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[ENTERPRISE-ERP-LIVE] Server listening on http://localhost:${PORT}`);
});
