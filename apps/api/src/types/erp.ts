export type ApprovalStatus = 'DRAFT' | 'CHECKED' | 'APPROVED' | 'POSTED' | 'REJECTED';
export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
export type VoucherType = 'JV' | 'PV' | 'RV' | 'TV' | 'CV';
export type WorkerAttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE' | 'INACTIVE';
export type EfficiencyAlertLevel = 'GREEN' | 'AMBER' | 'RED';

export type RoleCode =
  | 'SUPER_ADMIN'
  | 'GROUP_CFO'
  | 'PLANT_HEAD'
  | 'HR_MANAGER'
  | 'MERCHANDISER'
  | 'STOREKEEPER'
  | 'QC_INSPECTOR'
  | 'LINE_SUPERVISOR'
  | 'AUDITOR';

export type PermissionAction =
  | 'can_view'
  | 'can_create'
  | 'can_edit'
  | 'can_approve'
  | 'can_delete';

export type HrFormType =
  | 'WARNING_LETTER'
  | 'SHOW_CAUSE_NOTICE'
  | 'NOC'
  | 'SALARY_CERTIFICATE'
  | 'APPOINTMENT_LETTER'
  | 'EXPERIENCE_CERTIFICATE'
  | 'RESIGNATION_ACCEPTANCE'
  | 'LEAVE_APPLICATION';

export interface Company {
  id: string;
  code: string;
  name: string;
  legal_name: string;
  industry_sector: string;
  is_group_parent: boolean;
  base_currency: string;
  local_currency: string;
  bin_vat_no: string;
  tin_no: string;
  registered_address: string;
  is_active: boolean;
}

export interface ErpModuleDef {
  module_key: string;
  module_number: number;
  name: string;
  domain_group: string;
  icon_name: string;
  description: string;
  submodules: string[];
  is_priority: boolean;
}

export interface RolePermission {
  module_key: string;
  can_view: boolean;
  can_create: boolean;
  can_edit: boolean;
  can_approve: boolean;
  can_delete: boolean;
}

export interface UserRecord {
  id: string;
  company_id: string;
  role_code: RoleCode;
  role_name: string;
  employee_code: string;
  full_name: string;
  email: string;
  password_hash: string;
  department: string;
  is_active: boolean;
}

export interface AuthPrincipal {
  userId: string;
  email: string;
  fullName: string;
  roleCode: RoleCode;
  companyId: string;
  department: string;
}

export interface ChartOfAccount {
  id: string;
  company_id: string;
  account_code: string;
  account_name: string;
  account_type: AccountType;
  sub_category: string;
  normal_balance: 'DEBIT' | 'CREDIT';
  is_intercompany: boolean;
  is_control_account: boolean;
}

export interface GlVoucherLine {
  id: string;
  voucher_id: string;
  line_no: number;
  account_id: string;
  account_code: string;
  account_name: string;
  cost_center: string;
  description: string;
  debit_amount: number;
  credit_amount: number;
  partner_company_id: string | null;
}

export interface GlVoucher {
  id: string;
  company_id: string;
  company_code: string;
  company_name: string;
  voucher_no: string;
  voucher_type: VoucherType;
  voucher_date: string;
  fiscal_period: string;
  currency_code: string;
  fx_rate: number;
  category: string;
  narration: string;
  total_debit: number;
  total_credit: number;
  status: ApprovalStatus;
  is_intercompany: boolean;
  maker_id: string | null;
  checker_id: string | null;
  approver_id: string | null;
  checked_at: string | null;
  approved_at: string | null;
  posted_at: string | null;
  rejection_reason: string | null;
  lines: GlVoucherLine[];
  created_at: string;
  updated_at: string;
}

export interface GlKpiSnapshot {
  company_id: string;
  gl_assets_usd: number;
  total_transactions: number;
  trial_balance_status: string;
  net_cash_flow_ytd_usd: number;
  reconciliation_pct: number;
}

export interface HrLabourPolicy {
  id: string;
  policy_code: 'BD_RMG_2023' | 'BD_RMG_2018';
  policy_name: string;
  gazette_year: number;
  basic_salary_bdt: number;
  house_rent_pct: number;
  house_rent_bdt: number;
  medical_allowance_bdt: number;
  conveyance_bdt: number;
  food_allowance_bdt: number;
  statutory_min_gross_bdt: number;
  ot_divisor_hours: number;
  ot_multiplier: number;
  attendance_bonus_bdt: number;
  maternity_leave_days: number;
  maternity_pre_days: number;
  maternity_post_days: number;
  is_default: boolean;
}

export interface EmployeeRecord {
  id: string;
  company_id: string;
  employee_code: string;
  barcode_uid: string;
  biometric_device_id?: string;
  full_name: string;
  designation: string;
  department: string;
  production_section: string | null;
  grade_code: string;
  join_date: string;
  nid_number: string;
  blood_group: string;
  phone: string;
  email: string;
  assigned_shift?: string;
  payment_type?: 'CASH' | 'BANK' | 'MFS';
  bank_account_no?: string | null;
  wallet_number?: string | null;
  division?: string | null;
  district?: string | null;
  upazila_thana?: string | null;
  post_office?: string | null;
  union_ward?: string | null;
  village?: string | null;
  street_address?: string | null;
  emergency_contact_name?: string | null;
  nominee_name?: string | null;
  basic_salary_bdt: number;
  house_rent_bdt: number;
  medical_allowance_bdt: number;
  conveyance_bdt: number;
  food_allowance_bdt: number;
  gross_salary_bdt: number;
  employment_status: 'ACTIVE' | 'ON_LEAVE' | 'SUSPENDED' | 'RESIGNED' | 'TERMINATED';
}

export interface HrIssuedForm {
  id: string;
  company_id: string;
  reference_no: string;
  employee_id: string;
  employee_name: string;
  employee_code: string;
  form_type: HrFormType;
  subject: string;
  body_content: string;
  effective_date: string;
  status: ApprovalStatus;
  issued_by: string | null;
  created_at: string;
}

export interface AttendanceLogRecord {
  id: string;
  company_id: string;
  employee_id: string;
  employee_code: string;
  employee_name: string;
  biometric_device_id: string | null;
  attendance_date: string;
  status: 'PRESENT' | 'ABSENT' | 'LEAVE' | 'INACTIVE';
  check_in_at: string;
  ot_hours: number;
  scan_source: 'HID_BARCODE' | 'BIOMETRIC' | 'MANUAL';
  remarks: string | null;
}

export interface PayrollRunRecord {
  id: string;
  company_id: string;
  run_code: string;
  payroll_month: string;
  policy_code: 'BD_RMG_2023' | 'BD_RMG_2018';
  total_employees: number;
  total_gross_bdt: number;
  total_ot_bdt: number;
  total_bonus_bdt: number;
  total_net_payable_bdt: number;
  total_bank_bdt: number;
  total_mfs_bdt: number;
  total_cash_bdt: number;
  status: ApprovalStatus;
  gl_voucher_no: string | null;
  created_by: string | null;
  created_at: string;
}

export interface ProductionSection {
  section_code: string;
  section_name: string;
  uom: 'kg' | 'pcs';
  sort_order: number;
  default_smv: number;
}

export interface ProductionStyle {
  id: string;
  company_id: string;
  style_code: string;
  style_name: string;
  buyer_name: string;
  season: string;
  smv: number;
  hourly_target: number;
  order_qty: number;
  fob_price_usd: number;
  status: 'SAMPLING' | 'IN_PRODUCTION' | 'COMPLETED' | 'SHIPPED';
}

export interface ProductionHourlyLog {
  id: string;
  company_id: string;
  production_date: string;
  section_code: string;
  line_no: string;
  worker_id: string | null;
  worker_name: string;
  style_id: string;
  style_code: string;
  attendance_status: WorkerAttendanceStatus;
  downtime_reason: string | null;
  smv: number;
  hourly_target: number;
  h1: number;
  h2: number;
  h3: number;
  h4: number;
  h5: number;
  h6: number;
  h7: number;
  h8: number;
  total_output: number;
  efficiency_pct: number;
  alert_level: EfficiencyAlertLevel;
  updated_at: string;
}

export interface StudioModuleRecord {
  id: string;
  company_id: string;
  company_code: string;
  module_key: string;
  submodule_key: string;
  record_code: string;
  title: string;
  category: string;
  record_type: string;
  status: string;
  approval_status: ApprovalStatus;
  amount_usd: number;
  currency_code: string;
  record_date: string;
  owner_name: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AttachmentRecord {
  id: string;
  company_id: string;
  module_key: string;
  record_id: string;
  file_name: string;
  file_url: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_by: string | null;
  created_at: string;
}

export interface PrinterProfile {
  id: string;
  profile_code: string;
  profile_name: string;
  paper_format: 'CR80_PVC_ID' | 'A4_PORTRAIT' | 'LEGAL_LANDSCAPE' | 'THERMAL_80MM' | 'BARCODE_50X25MM';
  width_mm: number;
  height_mm: number;
  dpi: number;
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  css_page_rule: string;
  is_default: boolean;
}

export interface AuditLogEntry {
  id: string;
  company_id: string | null;
  user_id: string | null;
  user_email: string | null;
  ip_address: string;
  module_key: string;
  entity_type: string;
  entity_id: string;
  action: string;
  old_data: unknown;
  new_data: unknown;
  created_at: string;
}

export interface PosProductSku {
  id: string;
  company_id: string;
  sku_code: string;
  barcode_uid: string;
  product_name: string;
  category: string;
  size_label: string;
  color_label: string;
  retail_price_bdt: number;
  wholesale_price_bdt: number;
  vat_rate_pct: number;
  wh_bulk_qty: number;
  sr_retail_qty: number;
}

export interface PosStockTransfer {
  id: string;
  company_id: string;
  transfer_no: string;
  sku_id: string;
  sku_code: string;
  product_name: string;
  from_warehouse: 'WH-BULK' | 'SR-RETAIL';
  to_warehouse: 'WH-BULK' | 'SR-RETAIL';
  quantity: number;
  transferred_by: string | null;
  created_at: string;
}

export interface PosSaleItem {
  sku_id: string;
  sku_code: string;
  product_name: string;
  quantity: number;
  unit_price_bdt: number;
  line_total_bdt: number;
}

export interface PosSaleRecord {
  id: string;
  company_id: string;
  invoice_no: string;
  mushak_form: 'MUSHAK_6_3' | 'MUSHAK_6_7';
  sale_mode: 'RETAIL' | 'WHOLESALE';
  warehouse_source: 'SR-RETAIL' | 'WH-BULK';
  customer_name: string;
  customer_phone: string | null;
  payment_method: 'CASH' | 'CARD' | 'MFS' | 'BANK';
  subtotal_bdt: number;
  vat_bdt: number;
  grand_total_bdt: number;
  status: 'COMPLETED' | 'RETURNED';
  gl_voucher_no: string;
  return_credit_note_no: string | null;
  items: PosSaleItem[];
  created_by: string | null;
  created_at: string;
}
