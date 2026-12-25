export interface CompanyOption {
  id: string;
  code: string;
  name: string;
  sector: string;
  isGroup: boolean;
}

export interface ErpModuleMeta {
  key: string;
  number: number;
  name: string;
  domain:
    | 'Finance & Governance'
    | 'People & Welfare'
    | 'Manufacturing & Floor'
    | 'Commercial & Trade'
    | 'Supply Chain & Logistics'
    | 'Operations & Facilities'
    | 'Enterprise & Strategy'
    | 'Heavy Industry & IIoT';
  icon: string;
  description: string;
  submodules: string[];
  isPriority?: boolean;
  kpiBadge: string;
}

export const SISTER_CONCERNS: CompanyOption[] = [
  {
    id: '10000000-0000-0000-0000-000000000000',
    code: 'ALL_GROUP',
    name: 'All Group Consolidated',
    sector: 'Conglomerate Holding',
    isGroup: true,
  },
  {
    id: '10000000-0000-0000-0000-000000000001',
    code: 'ENT-TEX',
    name: 'Enterprise Textiles Ltd.',
    sector: 'Textiles & RMG',
    isGroup: false,
  },
  {
    id: '10000000-0000-0000-0000-000000000002',
    code: 'ENT-STL',
    name: 'Enterprise Steel & Heavy Ind.',
    sector: 'Steel & Heavy Industry',
    isGroup: false,
  },
  {
    id: '10000000-0000-0000-0000-000000000003',
    code: 'ENT-LOG',
    name: 'Enterprise Logistics & Port',
    sector: 'Port Logistics & Freight',
    isGroup: false,
  },
];

export const DOMAIN_GROUPS = [
  'All Domains',
  'Finance & Governance',
  'People & Welfare',
  'Manufacturing & Floor',
  'Commercial & Trade',
  'Supply Chain & Logistics',
  'Operations & Facilities',
  'Enterprise & Strategy',
  'Heavy Industry & IIoT',
] as const;

export const RBAC_ROLES = [
  { code: 'SUPER_ADMIN', label: 'Super Admin', user: 'Tariqul Rahman' },
  { code: 'GROUP_CFO', label: 'Group CFO', user: 'Farhana Chowdhury' },
  { code: 'PLANT_HEAD', label: 'Plant Head', user: 'Mahmudul Hasan' },
  { code: 'HR_MANAGER', label: 'HR Manager', user: 'Nusrat Jahan' },
  { code: 'MERCHANDISER', label: 'Merchandiser', user: 'Kamrul Islam' },
  { code: 'STOREKEEPER', label: 'Storekeeper', user: 'Rafiqul Islam' },
  { code: 'QC_INSPECTOR', label: 'QC Inspector', user: 'Sadia Afrin' },
  { code: 'LINE_SUPERVISOR', label: 'Line Supervisor', user: 'Mizanur Rahman' },
  { code: 'AUDITOR', label: 'Auditor (Read-Only)', user: 'Rezaul Karim' },
] as const;

export const ERP_MODULES: ErpModuleMeta[] = [
  { key: 'financial-management', number: 1, name: 'Financial Management', domain: 'Finance & Governance', icon: 'Landmark', description: 'CORE-10 General Ledger, AP, AR, Treasury & Cash, Tax & Audit, Costing & Fixed Assets', submodules: ['General Ledger (CORE-10)', 'Accounts Payable (AP)', 'Accounts Receivable (AR)', 'Treasury & Cash', 'Tax & Audit', 'Costing & Fixed Assets'], isPriority: true, kpiBadge: 'GL Balanced' },
  { key: 'human-capital-hrm', number: 2, name: 'Human Capital / HRM', domain: 'People & Welfare', icon: 'Users', description: 'Directory, Attendance, BD 2023 Payroll Engine, Recruitment, L&D & English HR Forms', submodules: ['Employee Directory', 'Attendance & Biometrics', 'BD RMG Payroll Engine', 'Recruitment & Onboarding', 'Learning & Development', 'BD Labour Policy', 'English HR Forms Studio'], isPriority: true, kpiBadge: '2023 Gazette' },
  { key: 'live-production-board', number: 3, name: 'Live Production & Floor Board', domain: 'Manufacturing & Floor', icon: 'Activity', description: '9-section live hourly output grid with SMV efficiency & GREEN/AMBER/RED alerts', submodules: ['Spinning (kg)', 'Knitting (kg)', 'Dyeing (kg)', 'Cutting (pcs)', 'Printing (pcs)', 'Embroidery (pcs)', 'Sewing (pcs)', 'Finishing (pcs)', 'Worker Hourly (pcs)'], isPriority: true, kpiBadge: '9 Sections' },
  { key: 'taxation-mushak-nbr', number: 4, name: 'Taxation & Mushak - NBR', domain: 'Finance & Governance', icon: 'Receipt', description: 'Mushak 6.3, 6.6 VDS, 9.1 VAT Return, TDS/AIT Challan & Corporate Tax Filing', submodules: ['Mushak 6.3 Tax Invoice', 'Mushak 6.6 VDS Certificate', 'Mushak 9.1 VAT Return', 'TDS / AIT Challan', 'Corporate Tax Filing'], kpiBadge: 'NBR Ready' },
  { key: 'treasury-banking-loans', number: 5, name: 'Treasury, Banking & Loans', domain: 'Finance & Governance', icon: 'Building2', description: 'LTR, EDF, OD/CC, FDR, PDC Cheque Register & Automated Bank Reconciliation', submodules: ['LTR Facilities', 'EDF Export Financing', 'OD / CC Limits', 'FDR Deposits', 'PDC Cheque Register', 'Bank Reconciliation'], kpiBadge: '99.85% Recon' },
  { key: 'commercial-merchandising', number: 6, name: 'Commercial & Merchandising', domain: 'Commercial & Trade', icon: 'ShoppingBag', description: 'Buyer Orders/PO, FOB Costing Sheet, Tech Pack, TNA Calendar, Samples & Shipments', submodules: ['Buyer Orders / PO', 'FOB Costing Sheet', 'Tech Pack Repository', 'TNA Calendar', 'Sample Tracker', 'Export Shipments'], kpiBadge: '3 Active Styles' },
  { key: 'security-gate-pass', number: 7, name: 'Security, Gate Pass & Visitor', domain: 'Operations & Facilities', icon: 'ShieldCheck', description: 'RGP, NRGP, Visitor Log, Vehicle Gate In/Out & Shift Log with HID Barcode Scan', submodules: ['Returnable Gate Pass (RGP)', 'Non-Returnable Gate Pass (NRGP)', 'Visitor Log', 'Vehicle Gate In/Out', 'Security Shift Log'], kpiBadge: 'HID Active' },
  { key: 'canteen-medical-welfare', number: 8, name: 'Canteen, Medical & Welfare', domain: 'People & Welfare', icon: 'HeartPulse', description: 'Clinic Log, Meal Coupons, Day-Care, Workers Welfare Fund & Grievance Register', submodules: ['Factory Clinic Log', 'Meal Coupons', 'Day-Care Registry', 'Workers Welfare Fund', 'Grievance Register'], kpiBadge: '100% Compliant' },
  { key: 'maintenance-utility-etp', number: 9, name: 'Maintenance, Utility & ETP', domain: 'Operations & Facilities', icon: 'Wrench', description: 'Breakdown Tickets, PM Schedule, Boiler/Steam, Generator/Power & WTP/ETP pH/COD/BOD', submodules: ['Breakdown Tickets', 'Preventive Maintenance (PM)', 'Boiler & Steam Log', 'Generator & Power', 'WTP / ETP (pH/COD/BOD)'], kpiBadge: 'pH 7.15 OK' },
  { key: 'subcontracting-job-work', number: 10, name: 'Sub-Contracting & Job Work', domain: 'Manufacturing & Floor', icon: 'Repeat', description: 'Cut-to-Pack, Dyeing/Print Outsource, Send/Receive Challans & Vendor Billing', submodules: ['Cut-to-Pack Orders', 'Dyeing / Print Outsource', 'Send & Receive Challans', 'Sub-Contractor Billing'], kpiBadge: '4 Vendors' },
  { key: 'supply-chain-procurement', number: 11, name: 'Supply Chain & Procurement', domain: 'Supply Chain & Logistics', icon: 'Truck', description: 'PR, RFQ, PO, Vendor Sourcing, GRN & Supplier Portal with Maker-Checker', submodules: ['Purchase Requisition (PR)', 'Request for Quotation (RFQ)', 'Purchase Orders (PO)', 'Vendor Sourcing', 'Goods Receipt Note (GRN)', 'Supplier Portal'], kpiBadge: 'Maker-Checker' },
  { key: 'inventory-warehouse', number: 12, name: 'Inventory & Warehouse', domain: 'Supply Chain & Logistics', icon: 'Package', description: 'SKU/Barcode Master, Multi-Site Bin Control, FIFO/Avg Valuation, Cycle Count & RMA', submodules: ['SKU & Barcode Master', 'Multi-Site Bin Control', 'FIFO / Avg Valuation', 'Cycle Count', 'RMA & Returns'], kpiBadge: 'HID Scan' },
  { key: 'manufacturing-mes', number: 13, name: 'Manufacturing & Production', domain: 'Manufacturing & Floor', icon: 'Factory', description: 'MPS, MRP, BOM & Routing, Work Orders, Shop Floor MES & Quality Control', submodules: ['Master Production Schedule (MPS)', 'Material Requirements (MRP)', 'BOM & Routing', 'Work Orders', 'Shop Floor MES', 'Quality Control (QC)'], kpiBadge: 'MES Live' },
  { key: 'sales-crm', number: 14, name: 'Sales & CRM', domain: 'Commercial & Trade', icon: 'Briefcase', description: 'Leads, Quotations, Contracts, Sales Orders, Billing & Commissions Ledger', submodules: ['Leads Pipeline', 'Quotations', 'Customer Contracts', 'Sales Orders', 'Customer Billing', 'Sales Commissions'], kpiBadge: 'EU / US Buyers' },
  { key: 'import-export-lc', number: 15, name: 'Import, Export & LC Management', domain: 'Commercial & Trade', icon: 'Globe', description: 'Master LC, BTB LC, Commercial Invoice, Packing List, B/L & Customs/C&F', submodules: ['Master LC Register', 'Back-to-Back (BTB) LC', 'Commercial Invoice', 'Packing List', 'Bill of Lading (B/L)', 'Customs & C&F'], kpiBadge: 'SWIFT Ready' },
  { key: 'corporate-governance', number: 16, name: 'Corporate Governance', domain: 'Finance & Governance', icon: 'Scale', description: 'Share Register, Board Minutes, AGM/EGM, RJSC Filing & Dividend Register', submodules: ['Share Register', 'Board Minutes', 'AGM / EGM Records', 'RJSC Compliance Filing', 'Dividend Register'], kpiBadge: 'RJSC Sync' },
  { key: 'project-management', number: 17, name: 'Project Management', domain: 'Enterprise & Strategy', icon: 'FolderKanban', description: 'WBS, Gantt, Milestones, Timesheets, Project Costing & Portfolio PPM', submodules: ['Work Breakdown (WBS)', 'Gantt & Milestones', 'Timesheets', 'Project Costing', 'Portfolio PPM'], kpiBadge: 'PPM Active' },
  { key: 'business-intelligence', number: 18, name: 'Business Intelligence & BI', domain: 'Enterprise & Strategy', icon: 'BarChart3', description: 'Executive Dashboards, KPI Scorecards, Predictive Analytics & Custom Reports', submodules: ['Executive Dashboards', 'KPI Scorecards', 'Predictive Analytics', 'Custom Report Builder'], kpiBadge: 'Group BI' },
  { key: 'risk-compliance', number: 19, name: 'Risk & Compliance', domain: 'Finance & Governance', icon: 'AlertTriangle', description: 'Risk Matrix, Internal Controls, Audit Findings, Incident Register & Policy Library', submodules: ['Risk Matrix', 'Internal Controls', 'Audit Findings', 'Incident Register', 'Compliance Policy Library'], kpiBadge: 'Zero High Risk' },
  { key: 'it-system-admin', number: 20, name: 'IT & System Administration', domain: 'Enterprise & Strategy', icon: 'Settings', description: 'Users/IAM, API Keys, Webhooks, Immutable Audit Logs, Backups & Print Studio', submodules: ['Users & RBAC IAM', 'API Keys & Webhooks', 'Immutable Audit Logs', 'Database Backups', 'Print Studio Profiles', 'System Self-Check'], isPriority: true, kpiBadge: 'Self-Check OK' },
  { key: 'customer-service-support', number: 21, name: 'Customer Service & Support', domain: 'Commercial & Trade', icon: 'Headphones', description: 'Helpdesk Tickets, SLA Tracking, Knowledge Base & Buyer Feedback', submodules: ['Helpdesk Tickets', 'SLA Monitor', 'Knowledge Base', 'Customer Feedback'], kpiBadge: '99.2% SLA' },
  { key: 'rd-product-lifecycle', number: 22, name: 'R&D & Product Lifecycle', domain: 'Manufacturing & Floor', icon: 'FlaskConical', description: 'CAD/Tech Pack Versions, Prototypes, Lab Testing & Patents/IP Portfolio', submodules: ['CAD / Tech Pack Versions', 'Prototypes', 'Fabric & Steel Lab Testing', 'Patents & IP'], kpiBadge: 'PLM v2' },
  { key: 'marketing-campaigns', number: 23, name: 'Marketing & Campaigns', domain: 'Commercial & Trade', icon: 'Megaphone', description: 'Campaigns, Email/Digital Assets, Trade Exhibitions & ROI Tracking', submodules: ['Campaign Planner', 'Digital & Email Assets', 'Trade Events', 'ROI Analytics'], kpiBadge: 'ROI 4.2x' },
  { key: 'fleet-logistics', number: 24, name: 'Fleet & Logistics', domain: 'Supply Chain & Logistics', icon: 'Navigation', description: 'Vehicles, Route Optimization, Dispatch, Fuel Logs & Proof of Delivery (POD)', submodules: ['Vehicle Registry', 'Route Optimization', 'Dispatch Board', 'Fuel Consumption Logs', 'Proof of Delivery (POD)'], kpiBadge: 'Chattogram Port' },
  { key: 'field-operations', number: 25, name: 'Field Operations', domain: 'Operations & Facilities', icon: 'MapPin', description: 'Field Service Tickets, Technician Dispatch & Mobile Inspection Checklists', submodules: ['Field Service Tickets', 'Technician Dispatch', 'Mobile Checklists'], kpiBadge: 'Mobile Sync' },
  { key: 'legal-contracts', number: 26, name: 'Legal & Contract Management', domain: 'Finance & Governance', icon: 'FileText', description: 'Contract Authoring, Renewal Alerts, Legal Disputes & Statutory Licenses', submodules: ['Contract Authoring', 'Renewal Alerts', 'Disputes & Litigation', 'Statutory Licenses'], kpiBadge: '0 Overdue' },
  { key: 'esg-sustainability', number: 27, name: 'ESG & Sustainability', domain: 'Enterprise & Strategy', icon: 'Leaf', description: 'Carbon Footprint, Energy, Water/Waste Metrics & Green Compliance Audits', submodules: ['Carbon Footprint', 'Energy Telemetry', 'Water & Waste Metrics', 'ESG Compliance Audits'], kpiBadge: 'LEED Gold' },
  { key: 'facility-asset-management', number: 28, name: 'Facility & Asset Management', domain: 'Operations & Facilities', icon: 'Building', description: 'Property Portfolio, Preventive Maintenance & Space/Lease Administration', submodules: ['Property Portfolio', 'Facility PM Plans', 'Space & Lease Register'], kpiBadge: '3 Sites' },
  { key: 'task-workflow', number: 29, name: 'Task & Workflow Management', domain: 'Enterprise & Strategy', icon: 'CheckSquare', description: 'Kanban, Maker-Checker Approvals Queue, SLA Alerts & Team Collaboration', submodules: ['Kanban Workspace', 'Maker-Checker Approvals Queue', 'SLA Escalation Alerts', 'Team Collaboration'], kpiBadge: 'Queue Active' },
  { key: 'heavy-industry-plants', number: 30, name: 'Heavy Industry & Plants', domain: 'Heavy Industry & IIoT', icon: 'Flame', description: 'Steel/Smelting Batches, Assembly Automation, Yield & Furnace Downtime', submodules: ['Steel & Smelting Batches', 'Assembly Automation', 'Yield & Scrap Analytics', 'Furnace Downtime Log'], kpiBadge: '96.4% Yield' },
  { key: 'industry-40-iiot', number: 31, name: 'Industry 4.0 & IIoT', domain: 'Heavy Industry & IIoT', icon: 'Cpu', description: 'SCADA/PLC Sync, Sensor Telemetry, Predictive Maintenance & Edge Gateways', submodules: ['SCADA / PLC Sync', 'Sensor Telemetry', 'Predictive Maintenance', 'Edge Gateways'], kpiBadge: 'PLC Online' },
  { key: 'industrial-safety-hse', number: 32, name: 'Industrial Safety & HSE', domain: 'Heavy Industry & IIoT', icon: 'HardHat', description: 'Incident/Hazard Log, OSHA/ISO 45001, PPE Issuance & CAPA Actions', submodules: ['Incident & Hazard Log', 'OSHA / ISO 45001 Audits', 'PPE Issuance Register', 'CAPA Actions'], kpiBadge: 'ISO 45001' },
  { key: 'raw-materials-refining', number: 33, name: 'Raw Materials & Refining', domain: 'Heavy Industry & IIoT', icon: 'Layers', description: 'Ore Sourcing, Batch Blending, Quality Assay Lab & Silo Stock Levels', submodules: ['Ore & Scrap Sourcing', 'Batch Blending', 'Quality Assay Lab', 'Silo Level Monitor'], kpiBadge: 'Assay OK' },
  { key: 'capital-projects-capex', number: 34, name: 'Capital Projects & CapEx', domain: 'Heavy Industry & IIoT', icon: 'HardDrive', description: 'CapEx Proposals, Budget vs Actual, Civil Works & EPC Contractors', submodules: ['CapEx Proposals', 'Budget vs Actual', 'Civil Works Progress', 'EPC Contractors'], kpiBadge: 'On Budget' },
];
