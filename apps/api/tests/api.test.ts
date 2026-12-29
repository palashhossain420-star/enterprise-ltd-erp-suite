import assert from 'node:assert/strict';
import http from 'node:http';
import { after, before, describe, it } from 'node:test';
import { createApp } from '../src/app';

let server: http.Server;
let baseUrl = '';
let adminToken = '';
let auditorToken = '';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  return { status: res.status, data };
}

before(async () => {
  const app = createApp();
  server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address();
  assert(addr && typeof addr === 'object');
  baseUrl = `http://127.0.0.1:${addr.port}/api/v1`;
});

after(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('ENTERPRISE LTD. ERP API — Phase 2 Integration Suite', () => {
  it('authenticates SUPER_ADMIN and AUDITOR via JWT + bcrypt', async () => {
    const adminLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@enterprise-ltd.com', password: 'Enterprise@2026' }),
    });
    assert.equal(adminLogin.status, 200);
    assert.ok(adminLogin.data.token);
    assert.equal(adminLogin.data.user.role_code, 'SUPER_ADMIN');
    adminToken = adminLogin.data.token;

    const auditorLogin = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'auditor@enterprise-ltd.com', password: 'Enterprise@2026' }),
    });
    assert.equal(auditorLogin.status, 200);
    assert.equal(auditorLogin.data.user.role_code, 'AUDITOR');
    auditorToken = auditorLogin.data.token;
  });

  it('verifies exact 8 seeded balanced GL vouchers totaling $1,120,850.00 DR/CR (Diff: $0.00)', async () => {
    const res = await request('/gl/vouchers', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.summary.count, 8);
    assert.equal(res.data.summary.total_debit_usd, 1120850);
    assert.equal(res.data.summary.total_credit_usd, 1120850);
    assert.equal(res.data.summary.diff_usd, 0);
    assert.equal(res.data.summary.is_balanced, true);
  });

  it('enforces RBAC by blocking AUDITOR from creating GL vouchers', async () => {
    const res = await request('/gl/vouchers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        voucher_type: 'JV',
        voucher_date: '2026-04-18',
        narration: 'Unauthorized auditor entry attempt',
        lines: [
          { account_id: '40000000-0000-0000-0000-000000000001', description: 'DR', debit_amount: 100, credit_amount: 0 },
          { account_id: '40000000-0000-0000-0000-000000000008', description: 'CR', debit_amount: 0, credit_amount: 100 },
        ],
      }),
    });
    assert.equal(res.status, 403);
  });

  it('rejects unbalanced GL voucher transition out of DRAFT and allows balanced DRAFT -> CHECKED -> APPROVED -> POSTED', async () => {
    // 1. Create unbalanced DRAFT voucher
    const unbalanced = await request('/gl/vouchers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        voucher_no: 'JV-2026-UNBAL-1',
        voucher_type: 'JV',
        voucher_date: '2026-04-18',
        narration: 'Intentional unbalanced draft test',
        lines: [
          { account_id: '40000000-0000-0000-0000-000000000001', description: 'DR side', debit_amount: 5000, credit_amount: 0 },
          { account_id: '40000000-0000-0000-0000-000000000008', description: 'CR side', debit_amount: 0, credit_amount: 4500 },
        ],
      }),
    });
    assert.equal(unbalanced.status, 201);

    const blockedTransition = await request(`/gl/vouchers/${unbalanced.data.voucher.id}/transition`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ next_status: 'CHECKED' }),
    });
    assert.equal(blockedTransition.status, 422);

    // 2. Create balanced DRAFT voucher and walk full Maker-Checker lifecycle
    const balanced = await request('/gl/vouchers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        voucher_no: 'JV-2026-BAL-1',
        voucher_type: 'JV',
        voucher_date: '2026-04-18',
        narration: 'Balanced test voucher lifecycle',
        lines: [
          { account_id: '40000000-0000-0000-0000-000000000001', description: 'DR cash', debit_amount: 2500, credit_amount: 0 },
          { account_id: '40000000-0000-0000-0000-000000000008', description: 'CR revenue', debit_amount: 0, credit_amount: 2500 },
        ],
      }),
    });
    assert.equal(balanced.status, 201);
    const id = balanced.data.voucher.id;

    for (const next_status of ['CHECKED', 'APPROVED', 'POSTED']) {
      const step = await request(`/gl/vouchers/${id}/transition`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ next_status }),
      });
      assert.equal(step.status, 200);
      assert.equal(step.data.voucher.status, next_status);
    }

    // 3. Posted voucher must be immutable
    const postMutation = await request(`/gl/vouchers/${id}/transition`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ next_status: 'REJECTED' }),
    });
    assert.equal(postMutation.status, 422);
  });

  it('computes Bangladesh RMG 2023 Gazette payroll accurately (12,500 BDT Min Gross + OT + Bonus)', async () => {
    const res = await request('/hrm/payroll/calculate', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        policy_code: 'BD_RMG_2023',
        ot_hours: 20,
        eligible_for_attendance_bonus: true,
      }),
    });
    assert.equal(res.status, 200);
    const calc = res.data.calculation;
    assert.equal(calc.basicBdt, 6700);
    assert.equal(calc.houseRentBdt, 3350);
    assert.equal(calc.medicalBdt, 750);
    assert.equal(calc.conveyanceBdt, 450);
    assert.equal(calc.foodBdt, 1250);
    assert.equal(calc.grossBdt, 12500);
    assert.equal(calc.attendanceBonusBdt, 1000);
    assert.equal(calc.maternityLeaveDays, 120);
    const expectedOt = Number(((6700 / 208) * 2 * 20).toFixed(2));
    assert.equal(calc.otPayBdt, expectedOt);
    assert.equal(calc.netPayableBdt, Number((12500 + expectedOt + 1000).toFixed(2)));
  });

  it('returns all 34 ERP modules, 9 production sections, and immutable audit logs', async () => {
    const mods = await request('/modules', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(mods.status, 200);
    assert.equal(mods.data.total, 34);

    const secs = await request('/production/sections', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(secs.status, 200);
    assert.equal(secs.data.sections.length, 9);

    const audit = await request('/system/audit-logs', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(audit.status, 200);
    assert.equal(audit.data.immutable, true);
    assert.ok(audit.data.count >= 5);
  });

  it('supports HRM auto-next IDs, employee enrollment with Payment Type & Bangladesh Geo, PATCH update, and RBAC guard', async () => {
    const nextIds = await request('/hrm/employees/next-ids?prefix=TEX', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(nextIds.status, 200);
    assert.ok(String(nextIds.data.next_employee_code).startsWith('TEX-'));
    assert.equal(nextIds.data.next_biometric_device_id, '1151');

    const created = await request('/hrm/employees', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        employee_code: nextIds.data.next_employee_code,
        full_name: 'Nusrat Jahan',
        designation: 'Quality Inspector',
        department: 'Quality Assurance',
        production_section: 'FINISHING',
        grade_code: 'G3',
        join_date: '2026-04-20',
        nid_number: '19984414240009911',
        blood_group: 'A+',
        phone: '+8801711998877',
        email: 'nusrat.jahan@enterprise-ltd.com',
        payment_type: 'MFS',
        wallet_number: '01711998877',
        division: 'Dhaka',
        district: 'Gazipur',
        upazila_thana: 'Tongi',
        basic_salary_bdt: 7800,
      }),
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.employee.biometric_device_id, '1151');
    assert.equal(created.data.employee.payment_type, 'MFS');
    assert.equal(created.data.employee.wallet_number, '01711998877');
    assert.equal(created.data.employee.district, 'Gazipur');

    // Update payment type from MFS -> BANK and verify wallet_number clears while bank_account_no persists
    const updated = await request(`/hrm/employees/${created.data.employee.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        payment_type: 'BANK',
        bank_account_no: '105-204-0088123',
        employment_status: 'ON_LEAVE',
      }),
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.data.employee.payment_type, 'BANK');
    assert.equal(updated.data.employee.bank_account_no, '105-204-0088123');
    assert.equal(updated.data.employee.wallet_number, null);
    assert.equal(updated.data.employee.employment_status, 'ON_LEAVE');

    // Verify AUDITOR cannot PATCH employee
    const blocked = await request(`/hrm/employees/${created.data.employee.id}`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({ designation: 'Unauthorized Edit' }),
    });
    assert.equal(blocked.status, 403);
  });

  it('records biometric/HID attendance punch and posts balanced GL voucher on Payroll Run Maker-Checker completion', async () => {
    // 1. Punch by Biometric Device ID (1145 -> Salma Akter / TEX-1001)
    const punch = await request('/hrm/attendance/punch', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        identifier: '1145',
        attendance_date: '2026-04-20',
        scan_source: 'BIOMETRIC',
        ot_hours: 2,
      }),
    });
    assert.equal(punch.status, 201);
    assert.equal(punch.data.log.employee_code, 'TEX-1001');
    assert.equal(punch.data.log.status, 'PRESENT');

    // 2. Create DRAFT Payroll Run for ENT-TEX
    const createdRun = await request('/hrm/payroll/runs', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        payroll_month: '2026-04',
        policy_code: 'BD_RMG_2023',
        default_ot_hours: 12,
      }),
    });
    assert.equal(createdRun.status, 201);
    const run = createdRun.data.run;
    assert.equal(run.status, 'DRAFT');
    assert.ok(run.total_employees >= 5);
    const channelSum = Number((run.total_bank_bdt + run.total_mfs_bdt + run.total_cash_bdt).toFixed(2));
    assert.equal(channelSum, run.total_net_payable_bdt);

    // 3. Walk Maker-Checker DRAFT -> CHECKED -> APPROVED -> POSTED
    for (const next_status of ['CHECKED', 'APPROVED'] as const) {
      const step = await request(`/hrm/payroll/runs/${run.id}/transition`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
        body: JSON.stringify({ next_status }),
      });
      assert.equal(step.status, 200);
      assert.equal(step.data.run.status, next_status);
    }

    const posted = await request(`/hrm/payroll/runs/${run.id}/transition`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ next_status: 'POSTED' }),
    });
    assert.equal(posted.status, 200);
    assert.equal(posted.data.run.status, 'POSTED');
    assert.ok(posted.data.run.gl_voucher_no);
    assert.equal(posted.data.gl_voucher.total_debit, posted.data.gl_voucher.total_credit);
    assert.ok(posted.data.gl_voucher.total_debit > 0);

    // 4. Posted payroll run must be immutable
    const immutableCheck = await request(`/hrm/payroll/runs/${run.id}/transition`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ next_status: 'REJECTED' }),
    });
    assert.equal(immutableCheck.status, 422);
  });

  it('handles WH-BULK -> SR-RETAIL transfer, Mushak 6.3 POS sale with balanced GL voucher, and Mushak 6.7 return', async () => {
    const prods = await request('/pos/products', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(prods.status, 200);
    assert.ok(prods.data.products.length >= 4);
    const sku = prods.data.products[0];
    const startBulk = sku.wh_bulk_qty;
    const startRetail = sku.sr_retail_qty;

    // 1. Transfer 20 units WH-BULK -> SR-RETAIL
    const trf = await request('/pos/transfers', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        sku_id: sku.id,
        from_warehouse: 'WH-BULK',
        to_warehouse: 'SR-RETAIL',
        quantity: 20,
      }),
    });
    assert.equal(trf.status, 201);
    assert.equal(trf.data.sku.wh_bulk_qty, startBulk - 20);
    assert.equal(trf.data.sku.sr_retail_qty, startRetail + 20);

    // 2. Complete Retail POS Sale (Mushak 6.3) for 4 units
    const saleRes = await request('/pos/sales', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        sale_mode: 'RETAIL',
        customer_name: 'Dhaka Flagship Walk-in',
        payment_method: 'MFS',
        items: [{ sku_id: sku.id, quantity: 4 }],
      }),
    });
    assert.equal(saleRes.status, 201);
    assert.equal(saleRes.data.sale.mushak_form, 'MUSHAK_6_3');
    assert.equal(saleRes.data.gl_voucher.total_debit, saleRes.data.gl_voucher.total_credit);
    assert.ok(saleRes.data.gl_voucher.total_debit > 0);

    // 3. Process Mushak 6.7 Credit Note Return & verify balanced GL reversal
    const retRes = await request(`/pos/sales/${saleRes.data.sale.id}/return`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reason: 'Size exchange request' }),
    });
    assert.equal(retRes.status, 200);
    assert.equal(retRes.data.sale.status, 'RETURNED');
    assert.equal(retRes.data.sale.mushak_form, 'MUSHAK_6_7');
    assert.equal(retRes.data.reversal_voucher.total_debit, retRes.data.reversal_voucher.total_credit);

    // 4. Duplicate return must fail with 422 and AUDITOR cannot create POS sales
    const dupRet = await request(`/pos/sales/${saleRes.data.sale.id}/return`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reason: 'Duplicate return attempt' }),
    });
    assert.equal(dupRet.status, 422);

    const audBlock = await request('/pos/sales', {
      method: 'POST',
      headers: { Authorization: `Bearer ${auditorToken}` },
      body: JSON.stringify({
        company_id: '10000000-0000-0000-0000-000000000001',
        sale_mode: 'RETAIL',
        items: [{ sku_id: sku.id, quantity: 1 }],
      }),
    });
    assert.equal(audBlock.status, 403);
  });

  it('passes all 8 System Self-Check diagnostics (GL, 34 Modules, 9 Roles, BD 2023, Production, Audit, POS, HRM)', async () => {
    const res = await request('/system/self-check', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data.checks.length, 8);
    assert.equal(res.data.all_passed, true);
  });
});
