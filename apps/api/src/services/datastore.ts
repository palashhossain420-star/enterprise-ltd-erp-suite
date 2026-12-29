import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Pool } from 'pg';
import { env } from '../config/env';
import {
  AttachmentRecord,
  AttendanceLogRecord,
  AuditLogEntry,
  ChartOfAccount,
  Company,
  EmployeeRecord,
  ErpModuleDef,
  GlKpiSnapshot,
  GlVoucher,
  HrIssuedForm,
  HrLabourPolicy,
  PayrollRunRecord,
  PosProductSku,
  PosSaleRecord,
  PosStockTransfer,
  PrinterProfile,
  ProductionHourlyLog,
  ProductionSection,
  ProductionStyle,
  RoleCode,
  RolePermission,
  StudioModuleRecord,
  UserRecord,
} from '../types/erp';
import { computeHourlyProductionMetrics } from './productionEngine';

const ALL_GROUP_ID = '10000000-0000-0000-0000-000000000000';
const TEX_ID = '10000000-0000-0000-0000-000000000001';
const STL_ID = '10000000-0000-0000-0000-000000000002';
const LOG_ID = '10000000-0000-0000-0000-000000000003';

export class ErpDatastore {
  public pool: Pool | null = null;
  public pgConnected = false;

  public fxUsdBdt: number = env.defaultFxUsdBdt;
  public companies: Company[] = [];
  public modules: ErpModuleDef[] = [];
  public rolePermissions: Record<RoleCode, RolePermission[]> = {} as Record<RoleCode, RolePermission[]>;
  public users: UserRecord[] = [];
  public coa: ChartOfAccount[] = [];
  public glVouchers: GlVoucher[] = [];
  public glKpis: GlKpiSnapshot[] = [];
  public labourPolicies: HrLabourPolicy[] = [];
  public employees: EmployeeRecord[] = [];
  public attendanceLogs: AttendanceLogRecord[] = [];
  public payrollRuns: PayrollRunRecord[] = [];
  public posProducts: PosProductSku[] = [];
  public posTransfers: PosStockTransfer[] = [];
  public posSales: PosSaleRecord[] = [];
  public hrForms: HrIssuedForm[] = [];
  public productionSections: ProductionSection[] = [];
  public productionStyles: ProductionStyle[] = [];
  public productionLogs: ProductionHourlyLog[] = [];
  public studioRecords: StudioModuleRecord[] = [];
  public attachments: AttachmentRecord[] = [];
  public printerProfiles: PrinterProfile[] = [];
  private readonly _auditLogs: AuditLogEntry[] = [];

  constructor() {
    this.seedAll();
    this.initOptionalPostgres();
  }

  private async initOptionalPostgres(): Promise<void> {
    if (!env.databaseUrl) return;
    try {
      this.pool = new Pool({
        connectionString: env.databaseUrl,
        connectionTimeoutMillis: 2500,
      });
      await this.pool.query('SELECT 1');
      this.pgConnected = true;
    } catch {
      this.pgConnected = false;
    }
  }

  public getAuditLogs(limit = 100): readonly AuditLogEntry[] {
    return Object.freeze(this._auditLogs.slice(0, limit));
  }

  public appendAuditLog(entry: Omit<AuditLogEntry, 'id' | 'created_at'>): AuditLogEntry {
    const record: AuditLogEntry = Object.freeze({
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
      ...entry,
    });
    this._auditLogs.unshift(record);

    if (this.pgConnected && this.pool) {
      this.pool
        .query(
          `INSERT INTO audit_logs (company_id, user_id, ip_address, module_key, entity_type, entity_id, action, old_data, new_data)
           VALUES ($1, $2, $3::inet, $4, $5, $6, $7, $8::jsonb, $9::jsonb)`,
          [
            entry.company_id,
            entry.user_id,
            entry.ip_address || '127.0.0.1',
            entry.module_key,
            entry.entity_type,
            entry.entity_id,
            entry.action,
            entry.old_data ? JSON.stringify(entry.old_data) : null,
            entry.new_data ? JSON.stringify(entry.new_data) : null,
          ]
        )
        .catch(() => {
          // Preserve in-memory immutable log if Postgres write is unavailable
        });
    }
    return record;
  }

  public getCompanyById(companyId: string): Company | undefined {
    return this.companies.find((c) => c.id === companyId || c.code === companyId);
  }

  public getPermissionsForRole(roleCode: RoleCode): RolePermission[] {
    return this.rolePermissions[roleCode] || [];
  }

  public hasPermission(
    roleCode: RoleCode,
    moduleKey: string,
    action: keyof Omit<RolePermission, 'module_key'>
  ): boolean {
    if (roleCode === 'SUPER_ADMIN') return true;
    const perms = this.rolePermissions[roleCode] || [];
    const entry = perms.find((p) => p.module_key === moduleKey);
    return Boolean(entry && entry[action]);
  }

  private seedAll(): void {
    const now = '2026-04-18T08:00:00.000Z';
    const defaultHash = bcrypt.hashSync('Enterprise@2026', 8);

    this.companies = [
      {
        id: ALL_GROUP_ID,
        code: 'ALL_GROUP',
        name: 'All Group Consolidated',
        legal_name: 'Enterprise Ltd. — Group of Industry (Consolidated)',
        industry_sector: 'Conglomerate Holding',
        is_group_parent: true,
        base_currency: 'USD',
        local_currency: 'BDT',
        bin_vat_no: '000912458-0101',
        tin_no: '149283746510',
        registered_address: 'Enterprise Tower, Gulshan Avenue, Dhaka 1212, Bangladesh',
        is_active: true,
      },
      {
        id: TEX_ID,
        code: 'ENT-TEX',
        name: 'Enterprise Textiles Ltd.',
        legal_name: 'Enterprise Textiles & Composite RMG Ltd.',
        industry_sector: 'Textiles & Apparel (RMG)',
        is_group_parent: false,
        base_currency: 'USD',
        local_currency: 'BDT',
        bin_vat_no: '001124589-0203',
        tin_no: '258194736201',
        registered_address: 'Plot 42-48, Gazipur Industrial Zone, Dhaka, Bangladesh',
        is_active: true,
      },
      {
        id: STL_ID,
        code: 'ENT-STL',
        name: 'Enterprise Steel & Heavy Ind.',
        legal_name: 'Enterprise Steel & Heavy Industries Ltd.',
        industry_sector: 'Steel, Smelting & Heavy Mfg',
        is_group_parent: false,
        base_currency: 'USD',
        local_currency: 'BDT',
        bin_vat_no: '001198341-0402',
        tin_no: '369285147302',
        registered_address: 'Sitakunda Heavy Industrial Belt, Chattogram, Bangladesh',
        is_active: true,
      },
      {
        id: LOG_ID,
        code: 'ENT-LOG',
        name: 'Enterprise Logistics & Port',
        legal_name: 'Enterprise Logistics, Fleet & Port Services Ltd.',
        industry_sector: 'Port Logistics & Freight',
        is_group_parent: false,
        base_currency: 'USD',
        local_currency: 'BDT',
        bin_vat_no: '001247810-0501',
        tin_no: '471396258403',
        registered_address: 'Port Access Road, Patenga, Chattogram 4204, Bangladesh',
        is_active: true,
      },
    ];

    this.modules = [
      { module_key: 'financial-management', module_number: 1, name: 'Financial Management', domain_group: 'Finance & Governance', icon_name: 'Landmark', description: 'CORE-10 General Ledger, AP, AR, Treasury & Cash, Tax & Audit, Costing & Fixed Assets', submodules: ['General Ledger (CORE-10)', 'Accounts Payable (AP)', 'Accounts Receivable (AR)', 'Treasury & Cash', 'Tax & Audit', 'Costing & Fixed Assets'], is_priority: true },
      { module_key: 'human-capital-hrm', module_number: 2, name: 'Human Capital / HRM', domain_group: 'People & Welfare', icon_name: 'Users', description: 'Employee Directory, Attendance, BD 2023 Payroll Engine, Recruitment, L&D, English HR Forms', submodules: ['Employee Directory', 'Attendance & Biometrics', 'BD RMG Payroll Engine', 'Recruitment & Onboarding', 'Learning & Development', 'BD Labour Policy', 'English HR Forms Studio'], is_priority: true },
      { module_key: 'live-production-board', module_number: 3, name: 'Live Production & Floor Board', domain_group: 'Manufacturing & Floor', icon_name: 'Activity', description: '9-section live hourly production tracker with SMV efficiency & RAG alerts', submodules: ['Spinning (kg)', 'Knitting (kg)', 'Dyeing (kg)', 'Cutting (pcs)', 'Printing (pcs)', 'Embroidery (pcs)', 'Sewing (pcs)', 'Finishing (pcs)', 'Worker Hourly (pcs)'], is_priority: true },
      { module_key: 'taxation-mushak-nbr', module_number: 4, name: 'Taxation & Mushak - NBR', domain_group: 'Finance & Governance', icon_name: 'Receipt', description: 'Bangladesh NBR Mushak 6.3, 6.6 VDS, 9.1 VAT Return, TDS/AIT Challan & Corporate Tax', submodules: ['Mushak 6.3 Tax Invoice', 'Mushak 6.6 VDS Certificate', 'Mushak 9.1 VAT Return', 'TDS / AIT Challan', 'Corporate Tax Filing'], is_priority: false },
      { module_key: 'treasury-banking-loans', module_number: 5, name: 'Treasury, Banking & Loans', domain_group: 'Finance & Governance', icon_name: 'Building2', description: 'LTR, EDF, OD/CC credit lines, FDR register, PDC cheques & bank reconciliation', submodules: ['LTR Facilities', 'EDF Export Financing', 'OD / CC Limits', 'FDR Deposits', 'PDC Cheque Register', 'Bank Reconciliation'], is_priority: false },
      { module_key: 'commercial-merchandising', module_number: 6, name: 'Commercial & Merchandising', domain_group: 'Commercial & Trade', icon_name: 'ShoppingBag', description: 'Buyer POs, FOB Costing Sheet, Tech Pack, TNA Calendar, Samples & Shipments', submodules: ['Buyer Orders / PO', 'FOB Costing Sheet', 'Tech Pack Repository', 'TNA Calendar', 'Sample Tracker', 'Export Shipments'], is_priority: false },
      { module_key: 'security-gate-pass', module_number: 7, name: 'Security, Gate Pass & Visitor', domain_group: 'Operations & Facilities', icon_name: 'ShieldCheck', description: 'RGP, NRGP, Visitor Log, Vehicle Gate In/Out & Security Shift Logs with HID scan', submodules: ['Returnable Gate Pass (RGP)', 'Non-Returnable Gate Pass (NRGP)', 'Visitor Log', 'Vehicle Gate In/Out', 'Security Shift Log'], is_priority: false },
      { module_key: 'canteen-medical-welfare', module_number: 8, name: 'Canteen, Medical & Welfare', domain_group: 'People & Welfare', icon_name: 'HeartPulse', description: 'Factory Clinic Log, Meal Coupons, Day-Care, Welfare Fund & Grievance Register', submodules: ['Factory Clinic Log', 'Meal Coupons', 'Day-Care Registry', 'Workers Welfare Fund', 'Grievance Register'], is_priority: false },
      { module_key: 'maintenance-utility-etp', module_number: 9, name: 'Maintenance, Utility & ETP', domain_group: 'Operations & Facilities', icon_name: 'Wrench', description: 'Breakdown Tickets, PM Schedule, Boiler/Steam, Generator/Power & WTP/ETP Lab Metrics', submodules: ['Breakdown Tickets', 'Preventive Maintenance (PM)', 'Boiler & Steam Log', 'Generator & Power', 'WTP / ETP (pH/COD/BOD)'], is_priority: false },
      { module_key: 'subcontracting-job-work', module_number: 10, name: 'Sub-Contracting & Job Work', domain_group: 'Manufacturing & Floor', icon_name: 'Repeat', description: 'Cut-to-Pack, Dyeing/Print Outsource, Send/Receive Challans & Vendor Billing', submodules: ['Cut-to-Pack Orders', 'Dyeing / Print Outsource', 'Send & Receive Challans', 'Sub-Contractor Billing'], is_priority: false },
      { module_key: 'supply-chain-procurement', module_number: 11, name: 'Supply Chain & Procurement', domain_group: 'Supply Chain & Logistics', icon_name: 'Truck', description: 'Purchase Requisitions, RFQ, Purchase Orders, Vendor Sourcing, GRN & Supplier Portal', submodules: ['Purchase Requisition (PR)', 'Request for Quotation (RFQ)', 'Purchase Orders (PO)', 'Vendor Sourcing', 'Goods Receipt Note (GRN)', 'Supplier Portal'], is_priority: false },
      { module_key: 'inventory-warehouse', module_number: 12, name: 'Inventory & Warehouse', domain_group: 'Supply Chain & Logistics', icon_name: 'Package', description: 'SKU/Barcode control, Multi-Site Bin Management, FIFO/Avg Valuation, Cycle Count & RMA', submodules: ['SKU & Barcode Master', 'Multi-Site Bin Control', 'FIFO / Avg Valuation', 'Cycle Count', 'RMA & Returns'], is_priority: false },
      { module_key: 'manufacturing-mes', module_number: 13, name: 'Manufacturing & Production', domain_group: 'Manufacturing & Floor', icon_name: 'Factory', description: 'MPS, MRP, BOM & Routing, Work Orders, Shop Floor MES & Quality Control', submodules: ['Master Production Schedule (MPS)', 'Material Requirements (MRP)', 'BOM & Routing', 'Work Orders', 'Shop Floor MES', 'Quality Control (QC)'], is_priority: false },
      { module_key: 'sales-crm', module_number: 14, name: 'Sales & CRM', domain_group: 'Commercial & Trade', icon_name: 'Briefcase', description: 'Leads, Quotations, Contracts, Sales Orders, Billing & Commission Ledger', submodules: ['Leads Pipeline', 'Quotations', 'Customer Contracts', 'Sales Orders', 'Customer Billing', 'Sales Commissions'], is_priority: false },
      { module_key: 'import-export-lc', module_number: 15, name: 'Import, Export & LC Management', domain_group: 'Commercial & Trade', icon_name: 'Globe', description: 'Master LC, Back-to-Back LC, Commercial Invoice, Packing List, B/L & Customs/C&F', submodules: ['Master LC Register', 'Back-to-Back (BTB) LC', 'Commercial Invoice', 'Packing List', 'Bill of Lading (B/L)', 'Customs & C&F'], is_priority: false },
      { module_key: 'corporate-governance', module_number: 16, name: 'Corporate Governance', domain_group: 'Finance & Governance', icon_name: 'Scale', description: 'Share Register, Board Minutes, AGM/EGM Records, RJSC Filings & Dividend Distribution', submodules: ['Share Register', 'Board Minutes', 'AGM / EGM Records', 'RJSC Compliance Filing', 'Dividend Register'], is_priority: false },
      { module_key: 'project-management', module_number: 17, name: 'Project Management', domain_group: 'Enterprise & Strategy', icon_name: 'FolderKanban', description: 'WBS, Gantt Schedule, Milestones, Timesheets, Project Costing & Portfolio PPM', submodules: ['Work Breakdown (WBS)', 'Gantt & Milestones', 'Timesheets', 'Project Costing', 'Portfolio PPM'], is_priority: false },
      { module_key: 'business-intelligence', module_number: 18, name: 'Business Intelligence & BI', domain_group: 'Enterprise & Strategy', icon_name: 'BarChart3', description: 'Executive Dashboards, KPI Scorecards, Predictive Analytics & Custom Report Studio', submodules: ['Executive Dashboards', 'KPI Scorecards', 'Predictive Analytics', 'Custom Report Builder'], is_priority: false },
      { module_key: 'risk-compliance', module_number: 19, name: 'Risk & Compliance', domain_group: 'Finance & Governance', icon_name: 'AlertTriangle', description: 'Enterprise Risk Matrix, Internal Controls, Audit Findings, Incidents & Policy Library', submodules: ['Risk Matrix', 'Internal Controls', 'Audit Findings', 'Incident Register', 'Compliance Policy Library'], is_priority: false },
      { module_key: 'it-system-admin', module_number: 20, name: 'IT & System Administration', domain_group: 'Enterprise & Strategy', icon_name: 'Settings', description: 'IAM Users & Roles, API Keys, Webhooks, System Audit Logs, Backups & Printer Profiles', submodules: ['Users & RBAC IAM', 'API Keys & Webhooks', 'Immutable Audit Logs', 'Database Backups', 'Print Studio Profiles', 'System Self-Check'], is_priority: true },
      { module_key: 'customer-service-support', module_number: 21, name: 'Customer Service & Support', domain_group: 'Commercial & Trade', icon_name: 'Headphones', description: 'Helpdesk Tickets, SLA Tracking, Knowledge Base & Buyer Feedback Analytics', submodules: ['Helpdesk Tickets', 'SLA Monitor', 'Knowledge Base', 'Customer Feedback'], is_priority: false },
      { module_key: 'rd-product-lifecycle', module_number: 22, name: 'R&D & Product Lifecycle', domain_group: 'Manufacturing & Floor', icon_name: 'FlaskConical', description: 'CAD/Tech Pack Versions, Prototypes, Lab Testing & Patents/IP Portfolio', submodules: ['CAD / Tech Pack Versions', 'Prototypes', 'Fabric & Steel Lab Testing', 'Patents & IP'], is_priority: false },
      { module_key: 'marketing-campaigns', module_number: 23, name: 'Marketing & Campaigns', domain_group: 'Commercial & Trade', icon_name: 'Megaphone', description: 'Campaigns, Digital/Email Assets, Trade Exhibitions & Campaign ROI Tracking', submodules: ['Campaign Planner', 'Digital & Email Assets', 'Trade Events', 'ROI Analytics'], is_priority: false },
      { module_key: 'fleet-logistics', module_number: 24, name: 'Fleet & Logistics', domain_group: 'Supply Chain & Logistics', icon_name: 'Navigation', description: 'Vehicle Fleet, Route Optimization, Dispatch Orders, Fuel Logs & Proof of Delivery', submodules: ['Vehicle Registry', 'Route Optimization', 'Dispatch Board', 'Fuel Consumption Logs', 'Proof of Delivery (POD)'], is_priority: false },
      { module_key: 'field-operations', module_number: 25, name: 'Field Operations', domain_group: 'Operations & Facilities', icon_name: 'MapPin', description: 'Field Service Tickets, Technician Dispatch & Mobile Inspection Checklists', submodules: ['Field Service Tickets', 'Technician Dispatch', 'Mobile Checklists'], is_priority: false },
      { module_key: 'legal-contracts', module_number: 26, name: 'Legal & Contract Management', domain_group: 'Finance & Governance', icon_name: 'FileText', description: 'Contract Authoring, Renewal Alerts, Legal Disputes & Statutory Licenses', submodules: ['Contract Authoring', 'Renewal Alerts', 'Disputes & Litigation', 'Statutory Licenses'], is_priority: false },
      { module_key: 'esg-sustainability', module_number: 27, name: 'ESG & Sustainability', domain_group: 'Enterprise & Strategy', icon_name: 'Leaf', description: 'Carbon Footprint, Energy Intensity, Water/Waste Metrics & Green Compliance Audits', submodules: ['Carbon Footprint', 'Energy Telemetry', 'Water & Waste Metrics', 'ESG Compliance Audits'], is_priority: false },
      { module_key: 'facility-asset-management', module_number: 28, name: 'Facility & Asset Management', domain_group: 'Operations & Facilities', icon_name: 'Building', description: 'Property Portfolio, Preventive Maintenance & Industrial Space/Lease Control', submodules: ['Property Portfolio', 'Facility PM Plans', 'Space & Lease Register'], is_priority: false },
      { module_key: 'task-workflow', module_number: 29, name: 'Task & Workflow Management', domain_group: 'Enterprise & Strategy', icon_name: 'CheckSquare', description: 'Kanban Boards, Maker-Checker Approvals Queue, SLA Alerts & Team Collaboration', submodules: ['Kanban Workspace', 'Maker-Checker Approvals Queue', 'SLA Escalation Alerts', 'Team Collaboration'], is_priority: false },
      { module_key: 'heavy-industry-plants', module_number: 30, name: 'Heavy Industry & Plants', domain_group: 'Heavy Industry & IIoT', icon_name: 'Flame', description: 'Steel & Billet Smelting, Assembly Automation, Furnace Yield & Plant Downtime', submodules: ['Steel & Smelting Batches', 'Assembly Automation', 'Yield & Scrap Analytics', 'Furnace Downtime Log'], is_priority: false },
      { module_key: 'industry-40-iiot', module_number: 31, name: 'Industry 4.0 & IIoT', domain_group: 'Heavy Industry & IIoT', icon_name: 'Cpu', description: 'SCADA/PLC Sync, Sensor Telemetry, Predictive Maintenance & Edge Gateways', submodules: ['SCADA / PLC Sync', 'Sensor Telemetry', 'Predictive Maintenance', 'Edge Gateways'], is_priority: false },
      { module_key: 'industrial-safety-hse', module_number: 32, name: 'Industrial Safety & HSE', domain_group: 'Heavy Industry & IIoT', icon_name: 'HardHat', description: 'Incident/Hazard Logs, OSHA/ISO 45001 Audits, PPE Issuance & CAPA Tracking', submodules: ['Incident & Hazard Log', 'OSHA / ISO 45001 Audits', 'PPE Issuance Register', 'CAPA Actions'], is_priority: false },
      { module_key: 'raw-materials-refining', module_number: 33, name: 'Raw Materials & Refining', domain_group: 'Heavy Industry & IIoT', icon_name: 'Layers', description: 'Ore & Scrap Sourcing, Batch Blending, Quality Assay Lab & Silo Stock Levels', submodules: ['Ore & Scrap Sourcing', 'Batch Blending', 'Quality Assay Lab', 'Silo Level Monitor'], is_priority: false },
      { module_key: 'capital-projects-capex', module_number: 34, name: 'Capital Projects & CapEx', domain_group: 'Heavy Industry & IIoT', icon_name: 'HardDrive', description: 'CapEx Proposals, Budget vs Actual Tracking, Civil Works & EPC Contractors', submodules: ['CapEx Proposals', 'Budget vs Actual', 'Civil Works Progress', 'EPC Contractors'], is_priority: false },
    ];

    const allKeys = this.modules.map((m) => m.module_key);
    const buildPerms = (
      viewSet: string[] | 'ALL',
      createSet: string[] | 'ALL',
      editSet: string[] | 'ALL',
      approveSet: string[] | 'ALL',
      deleteSet: string[] | 'ALL'
    ): RolePermission[] =>
      allKeys.map((k) => ({
        module_key: k,
        can_view: viewSet === 'ALL' || viewSet.includes(k),
        can_create: createSet === 'ALL' || createSet.includes(k),
        can_edit: editSet === 'ALL' || editSet.includes(k),
        can_approve: approveSet === 'ALL' || approveSet.includes(k),
        can_delete: deleteSet === 'ALL' || deleteSet.includes(k),
      }));

    this.rolePermissions = {
      SUPER_ADMIN: buildPerms('ALL', 'ALL', 'ALL', 'ALL', 'ALL'),
      GROUP_CFO: buildPerms(
        'ALL',
        ['financial-management', 'taxation-mushak-nbr', 'treasury-banking-loans', 'import-export-lc', 'corporate-governance', 'risk-compliance', 'capital-projects-capex', 'business-intelligence'],
        ['financial-management', 'taxation-mushak-nbr', 'treasury-banking-loans', 'import-export-lc', 'corporate-governance', 'risk-compliance', 'capital-projects-capex'],
        ['financial-management', 'taxation-mushak-nbr', 'treasury-banking-loans', 'import-export-lc', 'supply-chain-procurement', 'human-capital-hrm', 'corporate-governance', 'capital-projects-capex', 'task-workflow'],
        []
      ),
      PLANT_HEAD: buildPerms(
        'ALL',
        ['live-production-board', 'manufacturing-mes', 'maintenance-utility-etp', 'subcontracting-job-work', 'heavy-industry-plants', 'industry-40-iiot', 'industrial-safety-hse', 'raw-materials-refining', 'security-gate-pass'],
        ['live-production-board', 'manufacturing-mes', 'maintenance-utility-etp', 'subcontracting-job-work', 'heavy-industry-plants', 'industry-40-iiot', 'industrial-safety-hse', 'raw-materials-refining'],
        ['live-production-board', 'manufacturing-mes', 'maintenance-utility-etp', 'subcontracting-job-work', 'heavy-industry-plants', 'industrial-safety-hse', 'security-gate-pass', 'task-workflow'],
        []
      ),
      HR_MANAGER: buildPerms(
        ['human-capital-hrm', 'canteen-medical-welfare', 'security-gate-pass', 'industrial-safety-hse', 'task-workflow', 'live-production-board'],
        ['human-capital-hrm', 'canteen-medical-welfare', 'industrial-safety-hse'],
        ['human-capital-hrm', 'canteen-medical-welfare'],
        ['human-capital-hrm', 'canteen-medical-welfare'],
        []
      ),
      MERCHANDISER: buildPerms(
        ['commercial-merchandising', 'import-export-lc', 'sales-crm', 'live-production-board', 'rd-product-lifecycle', 'subcontracting-job-work', 'inventory-warehouse'],
        ['commercial-merchandising', 'import-export-lc', 'sales-crm', 'rd-product-lifecycle', 'subcontracting-job-work'],
        ['commercial-merchandising', 'import-export-lc', 'sales-crm', 'rd-product-lifecycle'],
        [],
        []
      ),
      STOREKEEPER: buildPerms(
        ['inventory-warehouse', 'supply-chain-procurement', 'security-gate-pass', 'fleet-logistics', 'raw-materials-refining'],
        ['inventory-warehouse', 'supply-chain-procurement', 'security-gate-pass'],
        ['inventory-warehouse', 'security-gate-pass'],
        [],
        []
      ),
      QC_INSPECTOR: buildPerms(
        ['live-production-board', 'manufacturing-mes', 'rd-product-lifecycle', 'maintenance-utility-etp', 'raw-materials-refining', 'industrial-safety-hse'],
        ['manufacturing-mes', 'rd-product-lifecycle', 'maintenance-utility-etp', 'raw-materials-refining'],
        ['manufacturing-mes', 'rd-product-lifecycle', 'maintenance-utility-etp'],
        [],
        []
      ),
      LINE_SUPERVISOR: buildPerms(
        ['live-production-board', 'manufacturing-mes', 'maintenance-utility-etp', 'industrial-safety-hse'],
        ['live-production-board', 'maintenance-utility-etp'],
        ['live-production-board'],
        [],
        []
      ),
      AUDITOR: buildPerms('ALL', [], [], [], []),
    };

    this.users = [
      { id: '30000000-0000-0000-0000-000000000001', company_id: ALL_GROUP_ID, role_code: 'SUPER_ADMIN', role_name: 'Super Administrator', employee_code: 'EMP-0001', full_name: 'Tariqul Rahman', email: 'admin@enterprise-ltd.com', password_hash: defaultHash, department: 'Group IT & Governance', is_active: true },
      { id: '30000000-0000-0000-0000-000000000002', company_id: ALL_GROUP_ID, role_code: 'GROUP_CFO', role_name: 'Group Chief Financial Officer', employee_code: 'EMP-0002', full_name: 'Farhana Chowdhury', email: 'cfo@enterprise-ltd.com', password_hash: defaultHash, department: 'Group Finance & Treasury', is_active: true },
      { id: '30000000-0000-0000-0000-000000000003', company_id: TEX_ID, role_code: 'PLANT_HEAD', role_name: 'Plant Head / Director', employee_code: 'EMP-0003', full_name: 'Mahmudul Hasan', email: 'plant.head@enterprise-ltd.com', password_hash: defaultHash, department: 'Textiles Operations', is_active: true },
      { id: '30000000-0000-0000-0000-000000000004', company_id: TEX_ID, role_code: 'HR_MANAGER', role_name: 'HR & Compliance Manager', employee_code: 'EMP-0004', full_name: 'Nusrat Jahan', email: 'hr.manager@enterprise-ltd.com', password_hash: defaultHash, department: 'Human Capital & Compliance', is_active: true },
      { id: '30000000-0000-0000-0000-000000000005', company_id: TEX_ID, role_code: 'MERCHANDISER', role_name: 'Senior Merchandiser', employee_code: 'EMP-0005', full_name: 'Kamrul Islam', email: 'merchandiser@enterprise-ltd.com', password_hash: defaultHash, department: 'Commercial & Merchandising', is_active: true },
      { id: '30000000-0000-0000-0000-000000000006', company_id: ALL_GROUP_ID, role_code: 'AUDITOR', role_name: 'Internal & External Auditor', employee_code: 'EMP-0006', full_name: 'Rezaul Karim', email: 'auditor@enterprise-ltd.com', password_hash: defaultHash, department: 'Internal Audit & Risk', is_active: true },
    ];

    this.coa = [
      { id: '40000000-0000-0000-0000-000000000001', company_id: TEX_ID, account_code: '1010', account_name: 'Cash & Operating Bank Accounts', account_type: 'ASSET', sub_category: 'Current Assets', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000002', company_id: TEX_ID, account_code: '1120', account_name: 'Export Accounts Receivable', account_type: 'ASSET', sub_category: 'Current Assets', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000003', company_id: TEX_ID, account_code: '1210', account_name: 'Raw Cotton, Yarn & Fabric Inventory', account_type: 'ASSET', sub_category: 'Inventory', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000004', company_id: TEX_ID, account_code: '1310', account_name: 'Inter-Company Due From Affiliates', account_type: 'ASSET', sub_category: 'Inter-Company', normal_balance: 'DEBIT', is_intercompany: true, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000005', company_id: TEX_ID, account_code: '1590', account_name: 'Accumulated Depreciation — Machinery', account_type: 'ASSET', sub_category: 'Fixed Assets', normal_balance: 'CREDIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000006', company_id: TEX_ID, account_code: '2120', account_name: 'BTB LC Payable — Foreign Suppliers', account_type: 'LIABILITY', sub_category: 'Trade Finance', normal_balance: 'CREDIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000007', company_id: TEX_ID, account_code: '2210', account_name: 'Accrued Payroll & RMG Allowances', account_type: 'LIABILITY', sub_category: 'Current Liabilities', normal_balance: 'CREDIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000008', company_id: TEX_ID, account_code: '4010', account_name: 'RMG Export Sales Revenue', account_type: 'REVENUE', sub_category: 'Operating Revenue', normal_balance: 'CREDIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000009', company_id: TEX_ID, account_code: '5010', account_name: 'Raw Material & Yarn Consumption', account_type: 'EXPENSE', sub_category: 'Cost of Goods Sold', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000010', company_id: TEX_ID, account_code: '5110', account_name: 'Direct Labour & Statutory Payroll', account_type: 'EXPENSE', sub_category: 'Manufacturing Overhead', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000011', company_id: TEX_ID, account_code: '5410', account_name: 'Machinery & Plant Depreciation', account_type: 'EXPENSE', sub_category: 'Depreciation', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000021', company_id: STL_ID, account_code: '1010', account_name: 'Steel Plant Operating Bank', account_type: 'ASSET', sub_category: 'Current Assets', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000022', company_id: STL_ID, account_code: '2010', account_name: 'Utility & Power Accrued Payable', account_type: 'LIABILITY', sub_category: 'Current Liabilities', normal_balance: 'CREDIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000023', company_id: STL_ID, account_code: '2310', account_name: 'Inter-Company Due To Affiliates', account_type: 'LIABILITY', sub_category: 'Inter-Company', normal_balance: 'CREDIT', is_intercompany: true, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000024', company_id: STL_ID, account_code: '5210', account_name: 'Furnace Smelting & Power Expense', account_type: 'EXPENSE', sub_category: 'Plant Utilities', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: false },
      { id: '40000000-0000-0000-0000-000000000031', company_id: LOG_ID, account_code: '1010', account_name: 'Port Logistics Treasury Bank', account_type: 'ASSET', sub_category: 'Current Assets', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: true },
      { id: '40000000-0000-0000-0000-000000000032', company_id: LOG_ID, account_code: '5310', account_name: 'Port Freight & C&F Customs Expense', account_type: 'EXPENSE', sub_category: 'Logistics Cost', normal_balance: 'DEBIT', is_intercompany: false, is_control_account: false },
    ];

    const coaById = (id: string) => this.coa.find((c) => c.id === id)!;
    const compById = (id: string) => this.companies.find((c) => c.id === id)!;

    const mkVoucher = (
      id: string,
      company_id: string,
      voucher_no: string,
      voucher_type: GlVoucher['voucher_type'],
      voucher_date: string,
      category: string,
      narration: string,
      amount: number,
      drAccId: string,
      crAccId: string,
      cc: string,
      status: GlVoucher['status'],
      is_intercompany = false,
      partnerId: string | null = null
    ): GlVoucher => {
      const comp = compById(company_id);
      const dr = coaById(drAccId);
      const cr = coaById(crAccId);
      return {
        id,
        company_id,
        company_code: comp.code,
        company_name: comp.name,
        voucher_no,
        voucher_type,
        voucher_date,
        fiscal_period: '2026-04',
        currency_code: 'USD',
        fx_rate: 120,
        category,
        narration,
        total_debit: amount,
        total_credit: amount,
        status,
        is_intercompany,
        maker_id: '30000000-0000-0000-0000-000000000001',
        checker_id: '30000000-0000-0000-0000-000000000002',
        approver_id: status === 'APPROVED' || status === 'POSTED' ? '30000000-0000-0000-0000-000000000002' : null,
        checked_at: status !== 'DRAFT' ? now : null,
        approved_at: status === 'APPROVED' || status === 'POSTED' ? now : null,
        posted_at: status === 'POSTED' ? now : null,
        rejection_reason: null,
        lines: [
          { id: `${id}-l1`, voucher_id: id, line_no: 1, account_id: dr.id, account_code: dr.account_code, account_name: dr.account_name, cost_center: cc, description: `${narration} (DR)`, debit_amount: amount, credit_amount: 0, partner_company_id: partnerId },
          { id: `${id}-l2`, voucher_id: id, line_no: 2, account_id: cr.id, account_code: cr.account_code, account_name: cr.account_name, cost_center: cc, description: `${narration} (CR)`, debit_amount: 0, credit_amount: amount, partner_company_id: partnerId },
        ],
        created_at: now,
        updated_at: now,
      };
    };

    // Exact 8 balanced CORE-10 GL vouchers totaling $1,120,850.00 DR / $1,120,850.00 CR (Diff: $0.00)
    this.glVouchers = [
      mkVoucher('50000000-0000-0000-0000-000000000001', TEX_ID, 'JV-2026-11402', 'JV', '2026-04-18', 'Cost of Goods', 'Monthly Raw Cotton & Combed Yarn Consumption Accrual — Spinning & Knitting', 245000.0, '40000000-0000-0000-0000-000000000009', '40000000-0000-0000-0000-000000000003', 'CC-SPIN-01', 'POSTED'),
      mkVoucher('50000000-0000-0000-0000-000000000002', TEX_ID, 'PV-2026-09841', 'PV', '2026-04-17', 'Trade Finance', 'BTB LC Settlement — Imported 30s Combed Yarn Lot #BTB-26-088', 184500.0, '40000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000001', 'CC-COMM-01', 'POSTED'),
      mkVoucher('50000000-0000-0000-0000-000000000003', TEX_ID, 'JV-2026-11401', 'JV', '2026-04-16', 'Payroll & HR', 'RMG Factory Monthly Payroll & 2023 Statutory Allowance Provision', 162400.0, '40000000-0000-0000-0000-000000000010', '40000000-0000-0000-0000-000000000007', 'CC-RMG-HR', 'POSTED'),
      mkVoucher('50000000-0000-0000-0000-000000000004', TEX_ID, 'TV-2026-04210', 'TV', '2026-04-15', 'Inter-Company', 'Inter-Company Treasury Working Capital Transfer — Textiles to Steel', 150000.0, '40000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001', 'CC-GRP-IC', 'POSTED', true, STL_ID),
      mkVoucher('50000000-0000-0000-0000-000000000005', STL_ID, 'JV-2026-11400', 'JV', '2026-04-14', 'Plant Utilities', 'Steel Plant Billet Smelting & Captive Power Utility Allocation', 128750.0, '40000000-0000-0000-0000-000000000024', '40000000-0000-0000-0000-000000000022', 'CC-STL-FUR', 'APPROVED'),
      mkVoucher('50000000-0000-0000-0000-000000000006', LOG_ID, 'PV-2026-09839', 'PV', '2026-04-13', 'Port & Customs', 'Chattogram Port Freight, Demurrage & C&F Customs Duty Settlement', 96200.0, '40000000-0000-0000-0000-000000000032', '40000000-0000-0000-0000-000000000031', 'CC-LOG-PRT', 'CHECKED'),
      mkVoucher('50000000-0000-0000-0000-000000000007', TEX_ID, 'JV-2026-11399', 'JV', '2026-04-12', 'Fixed Assets', 'Fixed Assets Knitting & Dyeing Machinery Depreciation — Period 04', 84000.0, '40000000-0000-0000-0000-000000000011', '40000000-0000-0000-0000-000000000005', 'CC-FA-TEX', 'POSTED'),
      mkVoucher('50000000-0000-0000-0000-000000000008', TEX_ID, 'JV-2026-11398', 'JV', '2026-04-11', 'Export Revenue', 'Export Realization & EU Buyer Invoice Settlement — HM-Polo-09 Shipment', 70000.0, '40000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000008', 'CC-EXP-EU', 'POSTED'),
    ];

    this.glKpis = [
      { company_id: ALL_GROUP_ID, gl_assets_usd: 48200000.0, total_transactions: 142450, trial_balance_status: 'Balanced', net_cash_flow_ytd_usd: 531200000.0, reconciliation_pct: 99.85 },
      { company_id: TEX_ID, gl_assets_usd: 24600000.0, total_transactions: 78210, trial_balance_status: 'Balanced', net_cash_flow_ytd_usd: 284500000.0, reconciliation_pct: 99.91 },
      { company_id: STL_ID, gl_assets_usd: 15400000.0, total_transactions: 41120, trial_balance_status: 'Balanced', net_cash_flow_ytd_usd: 162300000.0, reconciliation_pct: 99.78 },
      { company_id: LOG_ID, gl_assets_usd: 8200000.0, total_transactions: 23120, trial_balance_status: 'Balanced', net_cash_flow_ytd_usd: 84400000.0, reconciliation_pct: 99.82 },
    ];

    this.labourPolicies = [
      { id: '60000000-0000-0000-0000-000000000001', policy_code: 'BD_RMG_2023', policy_name: 'Bangladesh RMG Minimum Wage Gazette 2023 (Current Default)', gazette_year: 2023, basic_salary_bdt: 6700, house_rent_pct: 50, house_rent_bdt: 3350, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, statutory_min_gross_bdt: 12500, ot_divisor_hours: 208, ot_multiplier: 2, attendance_bonus_bdt: 1000, maternity_leave_days: 120, maternity_pre_days: 60, maternity_post_days: 60, is_default: true },
      { id: '60000000-0000-0000-0000-000000000002', policy_code: 'BD_RMG_2018', policy_name: 'Bangladesh RMG Minimum Wage Gazette 2018 (Legacy Benchmark)', gazette_year: 2018, basic_salary_bdt: 4100, house_rent_pct: 40, house_rent_bdt: 1640, medical_allowance_bdt: 600, conveyance_bdt: 350, food_allowance_bdt: 900, statutory_min_gross_bdt: 8000, ot_divisor_hours: 208, ot_multiplier: 2, attendance_bonus_bdt: 500, maternity_leave_days: 112, maternity_pre_days: 56, maternity_post_days: 56, is_default: false },
    ];

    this.employees = [
      { id: '61000000-0000-0000-0000-000000000001', company_id: TEX_ID, employee_code: 'TEX-1001', barcode_uid: 'HID-TEX-1001', biometric_device_id: '1145', full_name: 'Salma Akter', designation: 'Senior Sewing Operator', department: 'Production', production_section: 'SEWING', grade_code: 'G3', join_date: '2022-03-10', nid_number: '1995482910384', blood_group: 'O+', phone: '+8801711001001', email: 'salma.akter@enterprise-ltd.com', payment_type: 'MFS', wallet_number: '01711001001', basic_salary_bdt: 7800, house_rent_bdt: 3900, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, gross_salary_bdt: 14150, employment_status: 'ACTIVE' },
      { id: '61000000-0000-0000-0000-000000000002', company_id: TEX_ID, employee_code: 'TEX-1002', barcode_uid: 'HID-TEX-1002', biometric_device_id: '1146', full_name: 'Rashedul Islam', designation: 'Junior Sewing Operator', department: 'Production', production_section: 'SEWING', grade_code: 'G4', join_date: '2024-01-15', nid_number: '1998482910385', blood_group: 'B+', phone: '+8801711001002', email: 'rashedul.i@enterprise-ltd.com', payment_type: 'MFS', wallet_number: '01711001002', basic_salary_bdt: 6700, house_rent_bdt: 3350, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, gross_salary_bdt: 12500, employment_status: 'ACTIVE' },
      { id: '61000000-0000-0000-0000-000000000003', company_id: TEX_ID, employee_code: 'TEX-1003', barcode_uid: 'HID-TEX-1003', biometric_device_id: '1147', full_name: 'Momena Begum', designation: 'Master Cutting Operator', department: 'Production', production_section: 'CUTTING', grade_code: 'G2', join_date: '2021-06-01', nid_number: '1993482910386', blood_group: 'A+', phone: '+8801711001003', email: 'momena.b@enterprise-ltd.com', payment_type: 'BANK', bank_account_no: '105-204-0041103', basic_salary_bdt: 8400, house_rent_bdt: 4200, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, gross_salary_bdt: 15050, employment_status: 'ACTIVE' },
      { id: '61000000-0000-0000-0000-000000000004', company_id: TEX_ID, employee_code: 'TEX-1004', barcode_uid: 'HID-TEX-1004', biometric_device_id: '1148', full_name: 'Sohel Mia', designation: 'Knitting Technician', department: 'Production', production_section: 'KNITTING', grade_code: 'G3', join_date: '2023-02-20', nid_number: '1996482910387', blood_group: 'AB+', phone: '+8801711001004', email: 'sohel.mia@enterprise-ltd.com', payment_type: 'CASH', basic_salary_bdt: 7200, house_rent_bdt: 3600, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, gross_salary_bdt: 13250, employment_status: 'ACTIVE' },
      { id: '61000000-0000-0000-0000-000000000005', company_id: TEX_ID, employee_code: 'TEX-1005', barcode_uid: 'HID-TEX-1005', biometric_device_id: '1149', full_name: 'Taslima Khatun', designation: 'Quality Finishing Lead', department: 'Production', production_section: 'FINISHING', grade_code: 'G2', join_date: '2020-09-12', nid_number: '1992482910388', blood_group: 'O-', phone: '+8801711001005', email: 'taslima.k@enterprise-ltd.com', payment_type: 'BANK', bank_account_no: '105-204-0041105', basic_salary_bdt: 8000, house_rent_bdt: 4000, medical_allowance_bdt: 750, conveyance_bdt: 450, food_allowance_bdt: 1250, gross_salary_bdt: 14450, employment_status: 'ACTIVE' },
      { id: '61000000-0000-0000-0000-000000000006', company_id: STL_ID, employee_code: 'STL-2001', barcode_uid: 'HID-STL-2001', biometric_device_id: '1150', full_name: 'Jahangir Alam', designation: 'Furnace Shift Engineer', department: 'Smelting', production_section: null, grade_code: 'E2', join_date: '2021-11-05', nid_number: '1990482910389', blood_group: 'A-', phone: '+8801711002001', email: 'jahangir.a@enterprise-ltd.com', payment_type: 'BANK', bank_account_no: '201-880-0092001', basic_salary_bdt: 24000, house_rent_bdt: 12000, medical_allowance_bdt: 1500, conveyance_bdt: 1000, food_allowance_bdt: 2000, gross_salary_bdt: 40500, employment_status: 'ACTIVE' },
    ];

    this.hrForms = [
      { id: '62000000-0000-0000-0000-000000000001', company_id: TEX_ID, reference_no: 'HRF-2026-001', employee_id: '61000000-0000-0000-0000-000000000001', employee_name: 'Salma Akter', employee_code: 'TEX-1001', form_type: 'SALARY_CERTIFICATE', subject: 'Monthly Salary & Statutory Breakdown Certificate', body_content: 'This is to certify that Ms. Salma Akter (ID: TEX-1001) is employed as Senior Sewing Operator under the 2023 Bangladesh RMG Wage Structure.', effective_date: '2026-04-15', status: 'APPROVED', issued_by: '30000000-0000-0000-0000-000000000004', created_at: now },
      { id: '62000000-0000-0000-0000-000000000002', company_id: TEX_ID, reference_no: 'HRF-2026-002', employee_id: '61000000-0000-0000-0000-000000000002', employee_name: 'Rashedul Islam', employee_code: 'TEX-1002', form_type: 'APPOINTMENT_LETTER', subject: 'Confirmed Appointment Letter — Grade 4 Operator', body_content: 'We are pleased to confirm the appointment of Mr. Rashedul Islam (ID: TEX-1002) with statutory minimum gross of 12,500 BDT plus overtime and attendance bonus.', effective_date: '2026-04-01', status: 'POSTED', issued_by: '30000000-0000-0000-0000-000000000004', created_at: now },
    ];

    this.productionSections = [
      { section_code: 'SPINNING', section_name: 'Spinning', uom: 'kg', sort_order: 1, default_smv: 4.5 },
      { section_code: 'KNITTING', section_name: 'Knitting', uom: 'kg', sort_order: 2, default_smv: 6.0 },
      { section_code: 'DYEING', section_name: 'Dyeing', uom: 'kg', sort_order: 3, default_smv: 8.2 },
      { section_code: 'CUTTING', section_name: 'Cutting', uom: 'pcs', sort_order: 4, default_smv: 3.4 },
      { section_code: 'PRINTING', section_name: 'Printing', uom: 'pcs', sort_order: 5, default_smv: 4.1 },
      { section_code: 'EMBROIDERY', section_name: 'Embroidery', uom: 'pcs', sort_order: 6, default_smv: 5.5 },
      { section_code: 'SEWING', section_name: 'Sewing', uom: 'pcs', sort_order: 7, default_smv: 14.2 },
      { section_code: 'FINISHING', section_name: 'Finishing', uom: 'pcs', sort_order: 8, default_smv: 4.8 },
      { section_code: 'WORKER_HOURLY', section_name: 'Worker Hourly', uom: 'pcs', sort_order: 9, default_smv: 12.0 },
    ];

    this.productionStyles = [
      { id: '70000000-0000-0000-0000-000000000001', company_id: TEX_ID, style_code: 'HM-Polo-09', style_name: 'Classic Pique Polo Shirt', buyer_name: 'H&M Europe AB', season: 'SS-2026', smv: 12.5, hourly_target: 120, order_qty: 45000, fob_price_usd: 6.85, status: 'IN_PRODUCTION' },
      { id: '70000000-0000-0000-0000-000000000002', company_id: TEX_ID, style_code: 'ZR-Denim-03', style_name: 'Relaxed Tapered Selvedge Denim', buyer_name: 'Inditex / Zara Spain', season: 'AW-2026', smv: 22.4, hourly_target: 85, order_qty: 32000, fob_price_usd: 13.4, status: 'IN_PRODUCTION' },
      { id: '70000000-0000-0000-0000-000000000003', company_id: TEX_ID, style_code: 'Nordic Hoodie-v2', style_name: 'Heavy Brushed Fleece Hoodie v2', buyer_name: 'Nordic Apparel Group', season: 'AW-2026', smv: 18.6, hourly_target: 100, order_qty: 28000, fob_price_usd: 11.2, status: 'IN_PRODUCTION' },
    ];

    const mkLog = (
      id: string,
      section_code: string,
      line_no: string,
      worker_id: string,
      worker_name: string,
      style_id: string,
      style_code: string,
      attendance_status: ProductionHourlyLog['attendance_status'],
      downtime_reason: string | null,
      smv: number,
      hourly_target: number,
      hours: [number, number, number, number, number, number, number, number]
    ): ProductionHourlyLog => {
      const [h1, h2, h3, h4, h5, h6, h7, h8] = hours;
      const metrics = computeHourlyProductionMetrics({
        attendance_status,
        hourly_target,
        h1,
        h2,
        h3,
        h4,
        h5,
        h6,
        h7,
        h8,
      });
      return {
        id,
        company_id: TEX_ID,
        production_date: '2026-04-18',
        section_code,
        line_no,
        worker_id,
        worker_name,
        style_id,
        style_code,
        attendance_status,
        downtime_reason,
        smv,
        hourly_target,
        h1,
        h2,
        h3,
        h4,
        h5,
        h6,
        h7,
        h8,
        ...metrics,
        updated_at: now,
      };
    };

    this.productionLogs = [
      mkLog('71000000-0000-0000-0000-000000000001', 'SEWING', 'Line-01', '61000000-0000-0000-0000-000000000001', 'Salma Akter', '70000000-0000-0000-0000-000000000001', 'HM-Polo-09', 'PRESENT', null, 12.5, 120, [118, 122, 115, 120, 116, 119, 121, 114]),
      mkLog('71000000-0000-0000-0000-000000000002', 'SEWING', 'Line-01', '61000000-0000-0000-0000-000000000002', 'Rashedul Islam', '70000000-0000-0000-0000-000000000002', 'ZR-Denim-03', 'PRESENT', null, 22.4, 85, [72, 70, 68, 74, 69, 71, 68, 70]),
      mkLog('71000000-0000-0000-0000-000000000003', 'CUTTING', 'Cut-02', '61000000-0000-0000-0000-000000000003', 'Momena Begum', '70000000-0000-0000-0000-000000000001', 'HM-Polo-09', 'PRESENT', null, 3.4, 220, [215, 224, 218, 220, 210, 225, 218, 212]),
      mkLog('71000000-0000-0000-0000-000000000004', 'KNITTING', 'Knt-04', '61000000-0000-0000-0000-000000000004', 'Sohel Mia', '70000000-0000-0000-0000-000000000003', 'Nordic Hoodie-v2', 'INACTIVE', 'Needle Breakage / PM', 6.0, 45, [42, 40, 12, 0, 38, 41, 40, 39]),
      mkLog('71000000-0000-0000-0000-000000000005', 'FINISHING', 'Fin-01', '61000000-0000-0000-0000-000000000005', 'Taslima Khatun', '70000000-0000-0000-0000-000000000003', 'Nordic Hoodie-v2', 'LEAVE', 'Approved Medical Leave', 4.8, 150, [0, 0, 0, 0, 0, 0, 0, 0]),
      mkLog('71000000-0000-0000-0000-000000000006', 'WORKER_HOURLY', 'Line-01', '61000000-0000-0000-0000-000000000001', 'Salma Akter', '70000000-0000-0000-0000-000000000001', 'HM-Polo-09', 'PRESENT', null, 12.5, 120, [118, 120, 116, 122, 119, 121, 117, 120]),
    ];

    this.printerProfiles = [
      { id: '80000000-0000-0000-0000-000000000001', profile_code: 'PRT-CR80', profile_name: 'CR80 PVC Employee ID Card (300 DPI)', paper_format: 'CR80_PVC_ID', width_mm: 85.6, height_mm: 53.98, dpi: 300, orientation: 'LANDSCAPE', css_page_rule: '@page { size: 85.6mm 53.98mm; margin: 0; }', is_default: false },
      { id: '80000000-0000-0000-0000-000000000002', profile_code: 'PRT-A4', profile_name: 'A4 Portrait — HR Forms & Vouchers', paper_format: 'A4_PORTRAIT', width_mm: 210, height_mm: 297, dpi: 300, orientation: 'PORTRAIT', css_page_rule: '@page { size: A4 portrait; margin: 12mm; }', is_default: true },
      { id: '80000000-0000-0000-0000-000000000003', profile_code: 'PRT-LEGAL', profile_name: 'Legal Landscape — Registers & GL', paper_format: 'LEGAL_LANDSCAPE', width_mm: 355.6, height_mm: 215.9, dpi: 300, orientation: 'LANDSCAPE', css_page_rule: '@page { size: legal landscape; margin: 10mm; }', is_default: false },
      { id: '80000000-0000-0000-0000-000000000004', profile_code: 'PRT-POS80', profile_name: '80mm Thermal Gate Pass & Receipt', paper_format: 'THERMAL_80MM', width_mm: 80, height_mm: 200, dpi: 203, orientation: 'PORTRAIT', css_page_rule: '@page { size: 80mm auto; margin: 2mm; }', is_default: false },
      { id: '80000000-0000-0000-0000-000000000005', profile_code: 'PRT-BAR5025', profile_name: '50x25mm SKU & Carton Barcode Label', paper_format: 'BARCODE_50X25MM', width_mm: 50, height_mm: 25, dpi: 300, orientation: 'LANDSCAPE', css_page_rule: '@page { size: 50mm 25mm; margin: 1mm; }', is_default: false },
    ];

    this.attachments = [
      { id: '81000000-0000-0000-0000-000000000001', company_id: TEX_ID, module_key: 'financial-management', record_id: 'JV-2026-11402', file_name: 'Yarn_Consumption_Requisition_Apr2026.pdf', file_url: '/uploads/Yarn_Consumption_Requisition_Apr2026.pdf', mime_type: 'application/pdf', file_size_bytes: 248320, uploaded_by: '30000000-0000-0000-0000-000000000001', created_at: now },
      { id: '81000000-0000-0000-0000-000000000002', company_id: TEX_ID, module_key: 'financial-management', record_id: 'PV-2026-09841', file_name: 'SCB_BTB_LC_Settlement_Advice.pdf', file_url: '/uploads/SCB_BTB_LC_Settlement_Advice.pdf', mime_type: 'application/pdf', file_size_bytes: 182450, uploaded_by: '30000000-0000-0000-0000-000000000002', created_at: now },
      { id: '81000000-0000-0000-0000-000000000003', company_id: TEX_ID, module_key: 'import-export-lc', record_id: 'MLC-2026-0812', file_name: 'HM_Master_LC_SWIFT_MT700.pdf', file_url: '/uploads/HM_Master_LC_SWIFT_MT700.pdf', mime_type: 'application/pdf', file_size_bytes: 412900, uploaded_by: '30000000-0000-0000-0000-000000000005', created_at: now },
    ];

    // Seed starter studio records for all non-priority studio modules (4..34) so every module has live CRUD data
    const companyCycle = [
      { id: TEX_ID, code: 'ENT-TEX' },
      { id: STL_ID, code: 'ENT-STL' },
      { id: LOG_ID, code: 'ENT-LOG' },
    ];
    this.studioRecords = this.modules.flatMap((mod, idx) => {
      const comp = companyCycle[idx % companyCycle.length];
      const prefix = mod.module_key.slice(0, 3).toUpperCase();
      return [
        {
          id: `90000000-0000-0000-0000-${String(mod.module_number).padStart(12, '0')}`,
          company_id: comp.id,
          company_code: comp.code,
          module_key: mod.module_key,
          submodule_key: mod.submodules[0] || mod.name,
          record_code: `${prefix}-2026-${1000 + mod.module_number}`,
          title: `${mod.submodules[0] || mod.name} — April 2026 Operational Register`,
          category: mod.domain_group,
          record_type: mod.submodules[0] || 'Standard',
          status: 'ACTIVE',
          approval_status: mod.module_number % 2 === 0 ? 'APPROVED' : 'CHECKED',
          amount_usd: Number((18500 + mod.module_number * 4250).toFixed(2)),
          currency_code: 'USD',
          record_date: '2026-04-18',
          owner_name: mod.module_number % 2 === 0 ? 'Farhana Chowdhury' : 'Mahmudul Hasan',
          metadata: { moduleNumber: mod.module_number, verified: true },
          created_at: now,
          updated_at: now,
        },
      ];
    });

    this.posProducts = [
      { id: '80000000-0000-0000-0000-000000000001', company_id: TEX_ID, sku_code: 'SKU-POLO-NVY-M', barcode_uid: '890100100101', product_name: 'Classic Pique Polo — Navy (M)', category: 'Knitwear', size_label: 'M', color_label: 'Navy', retail_price_bdt: 1250, wholesale_price_bdt: 820, vat_rate_pct: 7.5, wh_bulk_qty: 600, sr_retail_qty: 48 },
      { id: '80000000-0000-0000-0000-000000000002', company_id: TEX_ID, sku_code: 'SKU-DENIM-IND-32', barcode_uid: '890100100102', product_name: 'Selvedge Tapered Denim — Indigo (32)', category: 'Denim', size_label: '32', color_label: 'Indigo', retail_price_bdt: 2450, wholesale_price_bdt: 1680, vat_rate_pct: 7.5, wh_bulk_qty: 420, sr_retail_qty: 36 },
      { id: '80000000-0000-0000-0000-000000000003', company_id: TEX_ID, sku_code: 'SKU-HOODIE-CHR-L', barcode_uid: '890100100103', product_name: 'Heavy Fleece Hoodie v2 — Charcoal (L)', category: 'Outerwear', size_label: 'L', color_label: 'Charcoal', retail_price_bdt: 2100, wholesale_price_bdt: 1420, vat_rate_pct: 7.5, wh_bulk_qty: 350, sr_retail_qty: 28 },
      { id: '80000000-0000-0000-0000-000000000004', company_id: TEX_ID, sku_code: 'SKU-OXFD-WHT-L', barcode_uid: '890100100104', product_name: 'Executive Oxford Shirt — White (L)', category: 'Woven', size_label: 'L', color_label: 'White', retail_price_bdt: 1850, wholesale_price_bdt: 1220, vat_rate_pct: 7.5, wh_bulk_qty: 500, sr_retail_qty: 40 },
    ];

    this.appendAuditLog({
      company_id: ALL_GROUP_ID,
      user_id: '30000000-0000-0000-0000-000000000001',
      user_email: 'admin@enterprise-ltd.com',
      ip_address: '127.0.0.1',
      module_key: 'it-system-admin',
      entity_type: 'API_BOOTSTRAP',
      entity_id: 'SEED_V1',
      action: 'API_DATASTORE_READY',
      old_data: null,
      new_data: {
        vouchers: this.glVouchers.length,
        total_dr_usd: 1120850.0,
        total_cr_usd: 1120850.0,
        modules: this.modules.length,
        roles: Object.keys(this.rolePermissions).length,
      },
    });
  }
}

export const db = new ErpDatastore();
