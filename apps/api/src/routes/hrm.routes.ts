import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import { calculateBdRmgPayroll } from '../services/payrollEngine';
import { ApprovalStatus } from '../types/erp';
import {
  attendancePunchSchema,
  createEmployeeSchema,
  createHrFormSchema,
  createPayrollRunSchema,
  payrollCalculateSchema,
  transitionStatusSchema,
  updateEmployeeSchema,
} from '../validators/schemas';

export const hrmRouter = Router();

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';

function computeNextBiometricId(): string {
  const maxBio = db.employees.reduce((max, emp) => {
    const num = Number(String(emp.biometric_device_id || '').replace(/\D/g, ''));
    return Number.isFinite(num) && num > max ? num : max;
  }, 1150);
  return String(maxBio + 1);
}

hrmRouter.get('/policies', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (_req, res) => {
  res.json({ policies: db.labourPolicies });
});

hrmRouter.get('/employees/next-ids', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (req, res) => {
  const prefix = String(req.query.prefix || 'TEX').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6) || 'EMP';
  const maxCode = db.employees.reduce((max, emp) => {
    const m = emp.employee_code.match(/(\d+)$/);
    const num = m ? Number(m[1]) : 1000;
    return num > max && num < 2000 ? num : max;
  }, 1005);
  res.json({
    next_employee_code: `${prefix}-${maxCode + 1}`,
    next_biometric_device_id: computeNextBiometricId(),
  });
});

hrmRouter.get('/employees', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const employees =
    companyId === ALL_GROUP_ID
      ? db.employees
      : db.employees.filter((e) => e.company_id === companyId);
  res.json({ employees });
});

hrmRouter.post('/employees', requireAuth, requirePermission('human-capital-hrm', 'can_create'), (req, res, next) => {
  try {
    const parsed = createEmployeeSchema.parse(req.body);
    const policy = db.labourPolicies.find((p) => p.is_default) || db.labourPolicies[0];
    const houseRent = Number(((parsed.basic_salary_bdt * policy.house_rent_pct) / 100).toFixed(2));
    const gross = Number(
      (
        parsed.basic_salary_bdt +
        houseRent +
        policy.medical_allowance_bdt +
        policy.conveyance_bdt +
        policy.food_allowance_bdt
      ).toFixed(2)
    );

    const employee = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      employee_code: parsed.employee_code,
      barcode_uid: `HID-${parsed.employee_code}`,
      biometric_device_id: parsed.biometric_device_id || computeNextBiometricId(),
      full_name: parsed.full_name,
      designation: parsed.designation,
      department: parsed.department,
      production_section: parsed.production_section ?? null,
      grade_code: parsed.grade_code,
      join_date: parsed.join_date,
      nid_number: parsed.nid_number,
      blood_group: parsed.blood_group,
      phone: parsed.phone,
      email: parsed.email,
      assigned_shift: parsed.assigned_shift ?? 'Regular Shift (08:00 - 17:00)',
      payment_type: parsed.payment_type,
      bank_account_no: parsed.payment_type === 'BANK' ? (parsed.bank_account_no ?? null) : null,
      wallet_number: parsed.payment_type === 'MFS' ? (parsed.wallet_number ?? null) : null,
      division: parsed.division ?? null,
      district: parsed.district ?? null,
      upazila_thana: parsed.upazila_thana ?? null,
      post_office: parsed.post_office ?? null,
      union_ward: parsed.union_ward ?? null,
      village: parsed.village ?? null,
      street_address: parsed.street_address ?? null,
      emergency_contact_name: parsed.emergency_contact_name ?? null,
      nominee_name: parsed.nominee_name ?? null,
      basic_salary_bdt: parsed.basic_salary_bdt,
      house_rent_bdt: houseRent,
      medical_allowance_bdt: policy.medical_allowance_bdt,
      conveyance_bdt: policy.conveyance_bdt,
      food_allowance_bdt: policy.food_allowance_bdt,
      gross_salary_bdt: gross,
      employment_status: 'ACTIVE' as const,
    };

    db.employees.unshift(employee);

    writeAuditLog({
      req,
      companyId: employee.company_id,
      moduleKey: 'human-capital-hrm',
      entityType: 'EMPLOYEE',
      entityId: employee.employee_code,
      action: 'EMPLOYEE_CREATED',
      newData: employee,
    });

    res.status(201).json({ employee });
  } catch (err) {
    next(err);
  }
});

hrmRouter.patch('/employees/:id', requireAuth, requirePermission('human-capital-hrm', 'can_edit'), (req, res, next) => {
  try {
    const parsed = updateEmployeeSchema.parse(req.body);
    const existing = db.employees.find((e) => e.id === req.params.id || e.employee_code === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Not Found', message: 'Employee record not found.' });
      return;
    }

    const oldData = { ...existing };
    const nextBasic = parsed.basic_salary_bdt ?? existing.basic_salary_bdt;
    const policy = db.labourPolicies.find((p) => p.is_default) || db.labourPolicies[0];
    const nextHouseRent =
      parsed.basic_salary_bdt !== undefined
        ? Number(((nextBasic * policy.house_rent_pct) / 100).toFixed(2))
        : existing.house_rent_bdt;
    const nextGross = Number(
      (
        nextBasic +
        nextHouseRent +
        existing.medical_allowance_bdt +
        existing.conveyance_bdt +
        existing.food_allowance_bdt
      ).toFixed(2)
    );

    const nextPaymentType = parsed.payment_type ?? existing.payment_type ?? 'CASH';
    Object.assign(existing, {
      ...parsed,
      payment_type: nextPaymentType,
      bank_account_no:
        nextPaymentType === 'BANK'
          ? (parsed.bank_account_no !== undefined ? parsed.bank_account_no : existing.bank_account_no ?? null)
          : null,
      wallet_number:
        nextPaymentType === 'MFS'
          ? (parsed.wallet_number !== undefined ? parsed.wallet_number : existing.wallet_number ?? null)
          : null,
      basic_salary_bdt: nextBasic,
      house_rent_bdt: nextHouseRent,
      gross_salary_bdt: nextGross,
    });

    writeAuditLog({
      req,
      companyId: existing.company_id,
      moduleKey: 'human-capital-hrm',
      entityType: 'EMPLOYEE',
      entityId: existing.employee_code,
      action: 'EMPLOYEE_UPDATED',
      oldData,
      newData: existing,
    });

    res.json({ employee: existing });
  } catch (err) {
    next(err);
  }
});

hrmRouter.post(
  '/payroll/calculate',
  requireAuth,
  requirePermission('human-capital-hrm', 'can_view'),
  (req, res, next) => {
    try {
      const parsed = payrollCalculateSchema.parse(req.body);
      const policy = db.labourPolicies.find((p) => p.policy_code === parsed.policy_code);
      if (!policy) {
        res.status(404).json({ error: 'Not Found', message: 'Labour policy not found.' });
        return;
      }

      const calculation = calculateBdRmgPayroll({
        policy,
        basicSalaryBdt: parsed.basic_salary_bdt,
        otHours: parsed.ot_hours,
        eligibleForAttendanceBonus: parsed.eligible_for_attendance_bonus,
        includeHouseRent: parsed.include_house_rent,
        includeMedical: parsed.include_medical,
        includeConveyance: parsed.include_conveyance,
        includeFood: parsed.include_food,
        deductionsBdt: parsed.deductions_bdt,
      });

      res.json({ calculation });
    } catch (err) {
      next(err);
    }
  }
);

hrmRouter.get('/hr-forms', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const forms =
    companyId === ALL_GROUP_ID
      ? db.hrForms
      : db.hrForms.filter((f) => f.company_id === companyId);
  res.json({ forms });
});

hrmRouter.post('/hr-forms', requireAuth, requirePermission('human-capital-hrm', 'can_create'), (req, res, next) => {
  try {
    const parsed = createHrFormSchema.parse(req.body);
    const employee = db.employees.find((e) => e.id === parsed.employee_id);
    if (!employee) {
      res.status(404).json({ error: 'Not Found', message: 'Employee record not found.' });
      return;
    }

    const form = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      reference_no: `HRF-2026-${String(db.hrForms.length + 1).padStart(3, '0')}`,
      employee_id: employee.id,
      employee_name: employee.full_name,
      employee_code: employee.employee_code,
      form_type: parsed.form_type,
      subject: parsed.subject,
      body_content: parsed.body_content,
      effective_date: parsed.effective_date,
      status: 'DRAFT' as const,
      issued_by: req.user!.userId,
      created_at: new Date().toISOString(),
    };

    db.hrForms.unshift(form);

    writeAuditLog({
      req,
      companyId: form.company_id,
      moduleKey: 'human-capital-hrm',
      entityType: 'HR_ISSUED_FORM',
      entityId: form.reference_no,
      action: 'HR_FORM_ISSUED',
      newData: { reference_no: form.reference_no, form_type: form.form_type, employee: employee.employee_code },
    });

    res.status(201).json({ form });
  } catch (err) {
    next(err);
  }
});

hrmRouter.get('/attendance', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const dateFilter = req.query.attendance_date ? String(req.query.attendance_date) : null;
  let logs =
    companyId === ALL_GROUP_ID
      ? db.attendanceLogs
      : db.attendanceLogs.filter((l) => l.company_id === companyId);
  if (dateFilter) {
    logs = logs.filter((l) => l.attendance_date === dateFilter);
  }
  res.json({ logs });
});

hrmRouter.post('/attendance/punch', requireAuth, requirePermission('human-capital-hrm', 'can_create'), (req, res, next) => {
  try {
    const parsed = attendancePunchSchema.parse(req.body);
    const idLower = parsed.identifier.trim().toLowerCase();
    const employee = db.employees.find(
      (e) =>
        e.id.toLowerCase() === idLower ||
        e.employee_code.toLowerCase() === idLower ||
        e.barcode_uid.toLowerCase() === idLower ||
        (e.biometric_device_id && e.biometric_device_id.toLowerCase() === idLower)
    );
    if (!employee) {
      res.status(404).json({ error: 'Not Found', message: 'No employee matched the scanned badge or biometric ID.' });
      return;
    }

    const attendanceDate = parsed.attendance_date || new Date().toISOString().slice(0, 10);
    const record = {
      id: crypto.randomUUID(),
      company_id: employee.company_id,
      employee_id: employee.id,
      employee_code: employee.employee_code,
      employee_name: employee.full_name,
      biometric_device_id: employee.biometric_device_id ?? null,
      attendance_date: attendanceDate,
      status: 'PRESENT' as const,
      check_in_at: new Date().toISOString(),
      ot_hours: parsed.ot_hours,
      scan_source: parsed.scan_source,
      remarks: parsed.remarks ?? null,
    };

    db.attendanceLogs.unshift(record);

    writeAuditLog({
      req,
      companyId: employee.company_id,
      moduleKey: 'human-capital-hrm',
      entityType: 'ATTENDANCE_LOG',
      entityId: `${employee.employee_code}:${attendanceDate}`,
      action: 'ATTENDANCE_PUNCH_RECORDED',
      newData: record,
    });

    res.status(201).json({ log: record });
  } catch (err) {
    next(err);
  }
});

hrmRouter.get('/payroll/runs', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (req, res) => {
  const companyId = String(req.query.company_id || ALL_GROUP_ID);
  const runs =
    companyId === ALL_GROUP_ID
      ? db.payrollRuns
      : db.payrollRuns.filter((r) => r.company_id === companyId);
  res.json({ runs });
});

hrmRouter.post('/payroll/runs', requireAuth, requirePermission('human-capital-hrm', 'can_create'), (req, res, next) => {
  try {
    const parsed = createPayrollRunSchema.parse(req.body);
    const policy = db.labourPolicies.find((p) => p.policy_code === parsed.policy_code) || db.labourPolicies[0];
    const scoped =
      parsed.company_id === ALL_GROUP_ID
        ? db.employees.filter((e) => e.employment_status === 'ACTIVE')
        : db.employees.filter((e) => e.company_id === parsed.company_id && e.employment_status === 'ACTIVE');

    if (scoped.length === 0) {
      res.status(422).json({ error: 'Unprocessable Entity', message: 'No active employees found for payroll run.' });
      return;
    }

    let totalGross = 0;
    let totalOt = 0;
    let totalBonus = 0;
    let totalNet = 0;
    let totalBank = 0;
    let totalMfs = 0;
    let totalCash = 0;

    for (const emp of scoped) {
      const calc = calculateBdRmgPayroll({
        policy,
        basicSalaryBdt: emp.basic_salary_bdt,
        otHours: parsed.default_ot_hours,
        eligibleForAttendanceBonus: true,
      });
      totalGross += calc.grossBdt;
      totalOt += calc.otPayBdt;
      totalBonus += calc.attendanceBonusBdt;
      totalNet += calc.netPayableBdt;
      const ch = emp.payment_type || 'CASH';
      if (ch === 'BANK') totalBank += calc.netPayableBdt;
      else if (ch === 'MFS') totalMfs += calc.netPayableBdt;
      else totalCash += calc.netPayableBdt;
    }

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    const run = {
      id: crypto.randomUUID(),
      company_id: parsed.company_id,
      run_code: `PR-${parsed.payroll_month}-${String(db.payrollRuns.length + 1).padStart(3, '0')}`,
      payroll_month: parsed.payroll_month,
      policy_code: parsed.policy_code,
      total_employees: scoped.length,
      total_gross_bdt: round2(totalGross),
      total_ot_bdt: round2(totalOt),
      total_bonus_bdt: round2(totalBonus),
      total_net_payable_bdt: round2(totalNet),
      total_bank_bdt: round2(totalBank),
      total_mfs_bdt: round2(totalMfs),
      total_cash_bdt: round2(totalCash),
      status: 'DRAFT' as ApprovalStatus,
      gl_voucher_no: null,
      created_by: req.user!.userId,
      created_at: new Date().toISOString(),
    };

    db.payrollRuns.unshift(run);

    writeAuditLog({
      req,
      companyId: run.company_id,
      moduleKey: 'human-capital-hrm',
      entityType: 'PAYROLL_RUN',
      entityId: run.run_code,
      action: 'PAYROLL_RUN_CREATED',
      newData: run,
    });

    res.status(201).json({ run });
  } catch (err) {
    next(err);
  }
});

hrmRouter.patch(
  '/payroll/runs/:id/transition',
  requireAuth,
  requirePermission('human-capital-hrm', 'can_approve'),
  (req, res, next) => {
    try {
      const parsed = transitionStatusSchema.parse(req.body);
      const run = db.payrollRuns.find((r) => r.id === req.params.id || r.run_code === req.params.id);
      if (!run) {
        res.status(404).json({ error: 'Not Found', message: 'Payroll run not found.' });
        return;
      }

      if (run.status === 'POSTED') {
        res.status(422).json({
          error: 'Unprocessable Entity',
          message: `Posted payroll run ${run.run_code} is immutable.`,
        });
        return;
      }

      const allowed: Record<ApprovalStatus, ApprovalStatus[]> = {
        DRAFT: ['CHECKED', 'REJECTED'],
        CHECKED: ['APPROVED', 'REJECTED', 'DRAFT'],
        APPROVED: ['POSTED', 'REJECTED'],
        POSTED: [],
        REJECTED: ['DRAFT'],
      };

      if (!allowed[run.status].includes(parsed.next_status)) {
        res.status(422).json({
          error: 'Unprocessable Entity',
          message: `Invalid Maker-Checker transition from ${run.status} to ${parsed.next_status}.`,
        });
        return;
      }

      const oldStatus = run.status;
      run.status = parsed.next_status;

      // Auto-post balanced double-entry GL voucher when payroll run is POSTED
      let postedGlVoucher = null;
      if (parsed.next_status === 'POSTED') {
        const netUsd = Math.round(((run.total_net_payable_bdt / db.fxUsdBdt) + Number.EPSILON) * 100) / 100;
        const expenseAcct = db.coa.find((a) => a.account_type === 'EXPENSE') || db.coa[0];
        const cashAcct = db.coa.find((a) => a.account_type === 'ASSET') || db.coa[0];
        const voucherNo = `PV-PAY-${run.payroll_month}-${String(db.glVouchers.length + 1).padStart(3, '0')}`;
        const voucherId = crypto.randomUUID();
        postedGlVoucher = {
          id: voucherId,
          company_id: run.company_id,
          voucher_no: voucherNo,
          voucher_type: 'PV' as const,
          voucher_date: new Date().toISOString().slice(0, 10),
          fiscal_period: run.payroll_month,
          currency_code: 'USD' as const,
          fx_rate: db.fxUsdBdt,
          category: 'Payroll Disbursement',
          narration: `Auto-posted balanced payroll disbursement for ${run.run_code} (${run.total_employees} employees · BDT ${run.total_net_payable_bdt.toFixed(2)})`,
          is_intercompany: false,
          status: 'POSTED' as const,
          total_debit: netUsd,
          total_credit: netUsd,
          created_by: req.user!.userId,
          checked_by: req.user!.userId,
          approved_by: req.user!.userId,
          posted_by: req.user!.userId,
          posted_at: new Date().toISOString(),
          lines: [
            {
              id: crypto.randomUUID(),
              line_no: 1,
              account_id: expenseAcct.id,
              account_code: expenseAcct.account_code,
              account_name: expenseAcct.account_name,
              cost_center: 'CC-HRM-PAY',
              description: `Salary & Wages Expense (${run.run_code})`,
              debit_amount: netUsd,
              credit_amount: 0,
              partner_company_id: null,
            },
            {
              id: crypto.randomUUID(),
              line_no: 2,
              account_id: cashAcct.id,
              account_code: cashAcct.account_code,
              account_name: cashAcct.account_name,
              cost_center: 'CC-HRM-PAY',
              description: `Bank/MFS/Cash Payroll Disbursement (${run.run_code})`,
              debit_amount: 0,
              credit_amount: netUsd,
              partner_company_id: null,
            },
          ],
        };
        db.glVouchers.unshift(postedGlVoucher);
        run.gl_voucher_no = voucherNo;
      }

      writeAuditLog({
        req,
        companyId: run.company_id,
        moduleKey: 'human-capital-hrm',
        entityType: 'PAYROLL_RUN',
        entityId: run.run_code,
        action: `PAYROLL_RUN_${parsed.next_status}`,
        oldData: { status: oldStatus },
        newData: { status: run.status, gl_voucher_no: run.gl_voucher_no },
      });

      res.json({ run, gl_voucher: postedGlVoucher });
    } catch (err) {
      next(err);
    }
  }
);
