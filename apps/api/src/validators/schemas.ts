import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('A valid email address is required.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

export const fxRateUpdateSchema = z.object({
  rate: z.number().positive('FX rate must be greater than 0.').max(10000),
});

export const glVoucherLineSchema = z.object({
  account_id: z.string().min(1, 'Account ID is required.'),
  cost_center: z.string().max(64).default('CC-GEN-01'),
  description: z.string().min(2, 'Line description is required.'),
  debit_amount: z.number().min(0),
  credit_amount: z.number().min(0),
  partner_company_id: z.string().nullable().optional(),
});

export const createGlVoucherSchema = z.object({
  company_id: z.string().min(1, 'Company ID is required.'),
  voucher_no: z.string().min(4).max(40).optional(),
  voucher_type: z.enum(['JV', 'PV', 'RV', 'TV', 'CV']).default('JV'),
  voucher_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD date format.'),
  fiscal_period: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM fiscal period.').optional(),
  currency_code: z.enum(['USD', 'BDT']).default('USD'),
  fx_rate: z.number().positive().default(120),
  category: z.string().min(2).max(64).default('General Ledger'),
  narration: z.string().min(3, 'Narration is required.').max(500),
  is_intercompany: z.boolean().default(false),
  lines: z.array(glVoucherLineSchema).min(2, 'Double-entry voucher requires at least 2 lines.'),
});

export const transitionStatusSchema = z.object({
  next_status: z.enum(['DRAFT', 'CHECKED', 'APPROVED', 'POSTED', 'REJECTED']),
  rejection_reason: z.string().max(300).optional(),
});

export const bulkActionSchema = z.object({
  ids: z.array(z.string().min(1)).min(1, 'Select at least one record.'),
  action: z.enum(['APPROVE', 'PENDING', 'DELETE']),
});

export const payrollCalculateSchema = z.object({
  policy_code: z.enum(['BD_RMG_2023', 'BD_RMG_2018']).default('BD_RMG_2023'),
  basic_salary_bdt: z.number().positive().optional(),
  ot_hours: z.number().min(0).max(200).default(0),
  eligible_for_attendance_bonus: z.boolean().default(true),
  include_house_rent: z.boolean().default(true),
  include_medical: z.boolean().default(true),
  include_conveyance: z.boolean().default(true),
  include_food: z.boolean().default(true),
  deductions_bdt: z.number().min(0).default(0),
});

export const createEmployeeSchema = z.object({
  company_id: z.string().min(1),
  employee_code: z.string().min(3).max(40),
  biometric_device_id: z.string().max(32).optional(),
  full_name: z.string().min(2).max(140),
  designation: z.string().min(2).max(100),
  department: z.string().min(2).max(80),
  production_section: z.string().nullable().optional(),
  grade_code: z.string().default('G4'),
  join_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  nid_number: z.string().min(6).max(40).default('0000000000'),
  blood_group: z.string().max(8).default('O+'),
  phone: z.string().max(32).default('+8801700000000'),
  email: z.string().email(),
  assigned_shift: z.string().max(80).optional(),
  payment_type: z.enum(['CASH', 'BANK', 'MFS']).default('CASH'),
  bank_account_no: z.string().max(64).nullable().optional(),
  wallet_number: z.string().max(32).nullable().optional(),
  division: z.string().max(64).nullable().optional(),
  district: z.string().max(64).nullable().optional(),
  upazila_thana: z.string().max(80).nullable().optional(),
  post_office: z.string().max(80).nullable().optional(),
  union_ward: z.string().max(80).nullable().optional(),
  village: z.string().max(120).nullable().optional(),
  street_address: z.string().max(240).nullable().optional(),
  emergency_contact_name: z.string().max(120).nullable().optional(),
  nominee_name: z.string().max(120).nullable().optional(),
  basic_salary_bdt: z.number().min(4100),
});

export const updateEmployeeSchema = z.object({
  full_name: z.string().min(2).max(140).optional(),
  designation: z.string().min(2).max(100).optional(),
  department: z.string().min(2).max(80).optional(),
  production_section: z.string().nullable().optional(),
  grade_code: z.string().optional(),
  nid_number: z.string().min(6).max(40).optional(),
  blood_group: z.string().max(8).optional(),
  phone: z.string().max(32).optional(),
  email: z.string().email().optional(),
  biometric_device_id: z.string().max(32).optional(),
  assigned_shift: z.string().max(80).optional(),
  payment_type: z.enum(['CASH', 'BANK', 'MFS']).optional(),
  bank_account_no: z.string().max(64).nullable().optional(),
  wallet_number: z.string().max(32).nullable().optional(),
  division: z.string().max(64).nullable().optional(),
  district: z.string().max(64).nullable().optional(),
  upazila_thana: z.string().max(80).nullable().optional(),
  post_office: z.string().max(80).nullable().optional(),
  union_ward: z.string().max(80).nullable().optional(),
  village: z.string().max(120).nullable().optional(),
  street_address: z.string().max(240).nullable().optional(),
  emergency_contact_name: z.string().max(120).nullable().optional(),
  nominee_name: z.string().max(120).nullable().optional(),
  basic_salary_bdt: z.number().min(4100).optional(),
  employment_status: z.enum(['ACTIVE', 'ON_LEAVE', 'SUSPENDED', 'RESIGNED', 'TERMINATED']).optional(),
});

export const createHrFormSchema = z.object({
  company_id: z.string().min(1),
  employee_id: z.string().min(1),
  form_type: z.enum([
    'WARNING_LETTER',
    'SHOW_CAUSE_NOTICE',
    'NOC',
    'SALARY_CERTIFICATE',
    'APPOINTMENT_LETTER',
    'EXPERIENCE_CERTIFICATE',
    'RESIGNATION_ACCEPTANCE',
    'LEAVE_APPLICATION',
  ]),
  subject: z.string().min(3).max(200),
  body_content: z.string().min(10),
  effective_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const attendancePunchSchema = z.object({
  identifier: z.string().min(2).max(64),
  attendance_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  scan_source: z.enum(['HID_BARCODE', 'BIOMETRIC', 'MANUAL']).default('HID_BARCODE'),
  ot_hours: z.number().min(0).max(16).default(0),
  remarks: z.string().max(240).nullable().optional(),
});

export const createPayrollRunSchema = z.object({
  company_id: z.string().min(1),
  payroll_month: z.string().regex(/^\d{4}-\d{2}$/, 'Use YYYY-MM payroll month format.'),
  policy_code: z.enum(['BD_RMG_2023', 'BD_RMG_2018']).default('BD_RMG_2023'),
  default_ot_hours: z.number().min(0).max(200).default(12),
});

export const createProductionHourlySchema = z.object({
  company_id: z.string().min(1),
  production_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  section_code: z.string().min(2),
  line_no: z.string().min(1).max(32),
  worker_id: z.string().nullable().optional(),
  worker_name: z.string().min(2).max(120),
  style_id: z.string().min(1),
  attendance_status: z.enum(['PRESENT', 'ABSENT', 'LEAVE', 'INACTIVE']).default('PRESENT'),
  downtime_reason: z.string().max(120).nullable().optional(),
  smv: z.number().positive(),
  hourly_target: z.number().int().positive(),
  h1: z.number().min(0).default(0),
  h2: z.number().min(0).default(0),
  h3: z.number().min(0).default(0),
  h4: z.number().min(0).default(0),
  h5: z.number().min(0).default(0),
  h6: z.number().min(0).default(0),
  h7: z.number().min(0).default(0),
  h8: z.number().min(0).default(0),
});

export const updateProductionHourlySchema = z.object({
  attendance_status: z.enum(['PRESENT', 'ABSENT', 'LEAVE', 'INACTIVE']).optional(),
  downtime_reason: z.string().max(120).nullable().optional(),
  hourly_target: z.number().int().positive().optional(),
  h1: z.number().min(0).optional(),
  h2: z.number().min(0).optional(),
  h3: z.number().min(0).optional(),
  h4: z.number().min(0).optional(),
  h5: z.number().min(0).optional(),
  h6: z.number().min(0).optional(),
  h7: z.number().min(0).optional(),
  h8: z.number().min(0).optional(),
});

export const createStudioRecordSchema = z.object({
  company_id: z.string().min(1),
  submodule_key: z.string().min(2).max(80),
  title: z.string().min(2).max(200),
  category: z.string().min(2).max(80),
  record_type: z.string().min(2).max(64).default('Standard'),
  status: z.string().min(2).max(32).default('ACTIVE'),
  amount_usd: z.number().min(0).default(0),
  currency_code: z.enum(['USD', 'BDT']).default('USD'),
  record_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  owner_name: z.string().min(2).max(120).default('Operations Desk'),
  metadata: z.record(z.unknown()).default({}),
});

export const createAttachmentSchema = z.object({
  company_id: z.string().min(1),
  module_key: z.string().min(2),
  record_id: z.string().min(1),
  file_name: z.string().min(1).max(255),
  file_url: z.string().min(1),
  mime_type: z.string().min(3).max(120),
  file_size_bytes: z.number().int().min(0).max(25 * 1024 * 1024),
});

export const createPosTransferSchema = z.object({
  company_id: z.string().min(1),
  sku_id: z.string().min(1),
  from_warehouse: z.enum(['WH-BULK', 'SR-RETAIL']).default('WH-BULK'),
  to_warehouse: z.enum(['WH-BULK', 'SR-RETAIL']).default('SR-RETAIL'),
  quantity: z.number().int().positive(),
});

export const createPosSaleSchema = z.object({
  company_id: z.string().min(1),
  sale_mode: z.enum(['RETAIL', 'WHOLESALE']).default('RETAIL'),
  customer_name: z.string().min(2).max(140).default('Walk-in Customer'),
  customer_phone: z.string().max(32).nullable().optional(),
  payment_method: z.enum(['CASH', 'CARD', 'MFS', 'BANK']).default('CASH'),
  items: z
    .array(
      z.object({
        sku_id: z.string().min(1),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, 'At least one item is required for a POS sale.'),
});

export const createPosReturnSchema = z.object({
  reason: z.string().min(3).max(240).default('Customer return / Mushak 6.7 Credit Note'),
});
