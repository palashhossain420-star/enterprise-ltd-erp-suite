import crypto from 'crypto';
import { Router } from 'express';
import { writeAuditLog } from '../middleware/audit';
import { requireAuth, requirePermission } from '../middleware/auth';
import { db } from '../services/datastore';
import { calculateBdRmgPayroll } from '../services/payrollEngine';
import {
  createEmployeeSchema,
  createHrFormSchema,
  payrollCalculateSchema,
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
