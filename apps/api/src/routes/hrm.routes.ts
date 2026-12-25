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
} from '../validators/schemas';

export const hrmRouter = Router();

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';

hrmRouter.get('/policies', requireAuth, requirePermission('human-capital-hrm', 'can_view'), (_req, res) => {
  res.json({ policies: db.labourPolicies });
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
