-- =============================================================================
-- ENTERPRISE LTD. — Group of Industry ERP Suite
-- PostgreSQL 16 Seed Data
-- Includes: 4 Sister Concern Contexts, 34 Core Modules, 9 RBAC Roles + Matrix,
--           Chart of Accounts, 8 Balanced GL Vouchers ($1,120,850.00 DR/CR),
--           BD RMG 2023 & 2018 Labour Policies, 9 Production Sections,
--           3 Production Styles, Print Studio Profiles & Operational Samples
-- Language: English Only
-- =============================================================================

BEGIN;

-- =============================================================================
-- 1. SISTER CONCERNS & GROUP CONSOLIDATION ENTITIES
-- =============================================================================

INSERT INTO companies (id, code, name, legal_name, industry_sector, is_group_parent, base_currency, local_currency, bin_vat_no, tin_no, registered_address)
VALUES
    ('10000000-0000-0000-0000-000000000000', 'ALL_GROUP', 'All Group Consolidated', 'Enterprise Ltd. — Group of Industry (Consolidated)', 'Conglomerate Holding', TRUE,  'USD', 'BDT', '000912458-0101', '149283746510', 'Enterprise Tower, Gulshan Avenue, Dhaka 1212, Bangladesh'),
    ('10000000-0000-0000-0000-000000000001', 'ENT-TEX',   'Enterprise Textiles Ltd.', 'Enterprise Textiles & Composite RMG Ltd.', 'Textiles & Apparel (RMG)', FALSE, 'USD', 'BDT', '001124589-0203', '258194736201', 'Plot 42-48, Gazipur Industrial Zone, Dhaka, Bangladesh'),
    ('10000000-0000-0000-0000-000000000002', 'ENT-STL',   'Enterprise Steel & Heavy Ind.', 'Enterprise Steel & Heavy Industries Ltd.', 'Steel, Smelting & Heavy Mfg', FALSE, 'USD', 'BDT', '001198341-0402', '369285147302', 'Sitakunda Heavy Industrial Belt, Chattogram, Bangladesh'),
    ('10000000-0000-0000-0000-000000000003', 'ENT-LOG',   'Enterprise Logistics & Port', 'Enterprise Logistics, Fleet & Port Services Ltd.', 'Port Logistics & Freight', FALSE, 'USD', 'BDT', '001247810-0501', '471396258403', 'Port Access Road, Patenga, Chattogram 4204, Bangladesh')
ON CONFLICT (code) DO NOTHING;

INSERT INTO fx_rates (base_currency, quote_currency, rate, effective_date, is_active)
VALUES
    ('USD', 'BDT', 120.0000, '2026-01-01', TRUE)
ON CONFLICT (base_currency, quote_currency, effective_date) DO NOTHING;

-- =============================================================================
-- 2. ALL 34 CORE ERP MODULES CATALOG
-- =============================================================================

INSERT INTO erp_modules (module_key, module_number, name, domain_group, icon_name, description, submodules, is_priority)
VALUES
    ('financial-management',      1,  'Financial Management',          'Finance & Governance',      'Landmark',      'CORE-10 General Ledger, AP, AR, Treasury & Cash, Tax & Audit, Costing & Fixed Assets', '["General Ledger (CORE-10)","Accounts Payable (AP)","Accounts Receivable (AR)","Treasury & Cash","Tax & Audit","Costing & Fixed Assets"]'::jsonb, TRUE),
    ('human-capital-hrm',         2,  'Human Capital / HRM',           'People & Welfare',          'Users',         'Employee Directory, Attendance, BD 2023 Payroll Engine, Recruitment, L&D, English HR Forms', '["Employee Directory","Attendance & Biometrics","BD RMG Payroll Engine","Recruitment & Onboarding","Learning & Development","BD Labour Policy","English HR Forms Studio"]'::jsonb, TRUE),
    ('live-production-board',     3,  'Live Production & Floor Board', 'Manufacturing & Floor',     'Activity',      '9-section live hourly production tracker with SMV efficiency & RAG alerts', '["Spinning (kg)","Knitting (kg)","Dyeing (kg)","Cutting (pcs)","Printing (pcs)","Embroidery (pcs)","Sewing (pcs)","Finishing (pcs)","Worker Hourly (pcs)"]'::jsonb, TRUE),
    ('taxation-mushak-nbr',       4,  'Taxation & Mushak - NBR',       'Finance & Governance',      'Receipt',       'Bangladesh NBR Mushak 6.3, 6.6 VDS, 9.1 VAT Return, TDS/AIT Challan & Corporate Tax', '["Mushak 6.3 Tax Invoice","Mushak 6.6 VDS Certificate","Mushak 9.1 VAT Return","TDS / AIT Challan","Corporate Tax Filing"]'::jsonb, FALSE),
    ('treasury-banking-loans',    5,  'Treasury, Banking & Loans',     'Finance & Governance',      'Building2',     'LTR, EDF, OD/CC credit lines, FDR register, PDC cheques & bank reconciliation', '["LTR Facilities","EDF Export Financing","OD / CC Limits","FDR Deposits","PDC Cheque Register","Bank Reconciliation"]'::jsonb, FALSE),
    ('commercial-merchandising',  6,  'Commercial & Merchandising',    'Commercial & Trade',        'ShoppingBag',   'Buyer POs, FOB Costing Sheet, Tech Pack, TNA Calendar, Samples & Shipments', '["Buyer Orders / PO","FOB Costing Sheet","Tech Pack Repository","TNA Calendar","Sample Tracker","Export Shipments"]'::jsonb, FALSE),
    ('security-gate-pass',        7,  'Security, Gate Pass & Visitor', 'Operations & Facilities',   'ShieldCheck',   'RGP, NRGP, Visitor Log, Vehicle Gate In/Out & Security Shift Logs with HID scan', '["Returnable Gate Pass (RGP)","Non-Returnable Gate Pass (NRGP)","Visitor Log","Vehicle Gate In/Out","Security Shift Log"]'::jsonb, FALSE),
    ('canteen-medical-welfare',   8,  'Canteen, Medical & Welfare',    'People & Welfare',          'HeartPulse',    'Factory Clinic Log, Meal Coupons, Day-Care, Welfare Fund & Grievance Register', '["Factory Clinic Log","Meal Coupons","Day-Care Registry","Workers Welfare Fund","Grievance Register"]'::jsonb, FALSE),
    ('maintenance-utility-etp',   9,  'Maintenance, Utility & ETP',    'Operations & Facilities',   'Wrench',        'Breakdown Tickets, PM Schedule, Boiler/Steam, Generator/Power & WTP/ETP Lab Metrics', '["Breakdown Tickets","Preventive Maintenance (PM)","Boiler & Steam Log","Generator & Power","WTP / ETP (pH/COD/BOD)"]'::jsonb, FALSE),
    ('subcontracting-job-work',   10, 'Sub-Contracting & Job Work',    'Manufacturing & Floor',     'Repeat',        'Cut-to-Pack, Dyeing/Print Outsource, Send/Receive Challans & Vendor Billing', '["Cut-to-Pack Orders","Dyeing / Print Outsource","Send & Receive Challans","Sub-Contractor Billing"]'::jsonb, FALSE),
    ('supply-chain-procurement',  11, 'Supply Chain & Procurement',    'Supply Chain & Logistics',  'Truck',         'Purchase Requisitions, RFQ, Purchase Orders, Vendor Sourcing, GRN & Supplier Portal', '["Purchase Requisition (PR)","Request for Quotation (RFQ)","Purchase Orders (PO)","Vendor Sourcing","Goods Receipt Note (GRN)","Supplier Portal"]'::jsonb, FALSE),
    ('inventory-warehouse',       12, 'Inventory & Warehouse',         'Supply Chain & Logistics',  'Package',       'SKU/Barcode control, Multi-Site Bin Management, FIFO/Avg Valuation, Cycle Count & RMA', '["SKU & Barcode Master","Multi-Site Bin Control","FIFO / Avg Valuation","Cycle Count","RMA & Returns"]'::jsonb, FALSE),
    ('manufacturing-mes',         13, 'Manufacturing & Production',    'Manufacturing & Floor',     'Factory',       'MPS, MRP, BOM & Routing, Work Orders, Shop Floor MES & Quality Control', '["Master Production Schedule (MPS)","Material Requirements (MRP)","BOM & Routing","Work Orders","Shop Floor MES","Quality Control (QC)"]'::jsonb, FALSE),
    ('sales-crm',                 14, 'Sales & CRM',                   'Commercial & Trade',        'Briefcase',     'Leads, Quotations, Contracts, Sales Orders, Billing & Commission Ledger', '["Leads Pipeline","Quotations","Customer Contracts","Sales Orders","Customer Billing","Sales Commissions"]'::jsonb, FALSE),
    ('import-export-lc',          15, 'Import, Export & LC Management','Commercial & Trade',        'Globe',         'Master LC, Back-to-Back LC, Commercial Invoice, Packing List, B/L & Customs/C&F', '["Master LC Register","Back-to-Back (BTB) LC","Commercial Invoice","Packing List","Bill of Lading (B/L)","Customs & C&F"]'::jsonb, FALSE),
    ('corporate-governance',      16, 'Corporate Governance',          'Finance & Governance',      'Scale',         'Share Register, Board Minutes, AGM/EGM Records, RJSC Filings & Dividend Distribution', '["Share Register","Board Minutes","AGM / EGM Records","RJSC Compliance Filing","Dividend Register"]'::jsonb, FALSE),
    ('project-management',        17, 'Project Management',            'Enterprise & Strategy',     'FolderKanban',  'WBS, Gantt Schedule, Milestones, Timesheets, Project Costing & Portfolio PPM', '["Work Breakdown (WBS)","Gantt & Milestones","Timesheets","Project Costing","Portfolio PPM"]'::jsonb, FALSE),
    ('business-intelligence',     18, 'Business Intelligence & BI',    'Enterprise & Strategy',     'BarChart3',     'Executive Dashboards, KPI Scorecards, Predictive Analytics & Custom Report Studio', '["Executive Dashboards","KPI Scorecards","Predictive Analytics","Custom Report Builder"]'::jsonb, FALSE),
    ('risk-compliance',           19, 'Risk & Compliance',             'Finance & Governance',      'AlertTriangle', 'Enterprise Risk Matrix, Internal Controls, Audit Findings, Incidents & Policy Library', '["Risk Matrix","Internal Controls","Audit Findings","Incident Register","Compliance Policy Library"]'::jsonb, FALSE),
    ('it-system-admin',           20, 'IT & System Administration',    'Enterprise & Strategy',     'Settings',      'IAM Users & Roles, API Keys, Webhooks, System Audit Logs, Backups & Printer Profiles', '["Users & RBAC IAM","API Keys & Webhooks","Immutable Audit Logs","Database Backups","Print Studio Profiles","System Self-Check"]'::jsonb, TRUE),
    ('customer-service-support',  21, 'Customer Service & Support',    'Commercial & Trade',        'Headphones',    'Helpdesk Tickets, SLA Tracking, Knowledge Base & Buyer Feedback Analytics', '["Helpdesk Tickets","SLA Monitor","Knowledge Base","Customer Feedback"]'::jsonb, FALSE),
    ('rd-product-lifecycle',      22, 'R&D & Product Lifecycle',       'Manufacturing & Floor',     'FlaskConical',  'CAD/Tech Pack Versions, Prototypes, Lab Testing & Patents/IP Portfolio', '["CAD / Tech Pack Versions","Prototypes","Fabric & Steel Lab Testing","Patents & IP"]'::jsonb, FALSE),
    ('marketing-campaigns',       23, 'Marketing & Campaigns',         'Commercial & Trade',        'Megaphone',     'Campaigns, Digital/Email Assets, Trade Exhibitions & Campaign ROI Tracking', '["Campaign Planner","Digital & Email Assets","Trade Events","ROI Analytics"]'::jsonb, FALSE),
    ('fleet-logistics',           24, 'Fleet & Logistics',             'Supply Chain & Logistics',  'Navigation',    'Vehicle Fleet, Route Optimization, Dispatch Orders, Fuel Logs & Proof of Delivery', '["Vehicle Registry","Route Optimization","Dispatch Board","Fuel Consumption Logs","Proof of Delivery (POD)"]'::jsonb, FALSE),
    ('field-operations',          25, 'Field Operations',              'Operations & Facilities',   'MapPin',        'Field Service Tickets, Technician Dispatch & Mobile Inspection Checklists', '["Field Service Tickets","Technician Dispatch","Mobile Checklists"]'::jsonb, FALSE),
    ('legal-contracts',           26, 'Legal & Contract Management',   'Finance & Governance',      'FileText',      'Contract Authoring, Renewal Alerts, Legal Disputes & Statutory Licenses', '["Contract Authoring","Renewal Alerts","Disputes & Litigation","Statutory Licenses"]'::jsonb, FALSE),
    ('esg-sustainability',        27, 'ESG & Sustainability',          'Enterprise & Strategy',     'Leaf',          'Carbon Footprint, Energy Intensity, Water/Waste Metrics & Green Compliance Audits', '["Carbon Footprint","Energy Telemetry","Water & Waste Metrics","ESG Compliance Audits"]'::jsonb, FALSE),
    ('facility-asset-management', 28, 'Facility & Asset Management',   'Operations & Facilities',   'Building',      'Property Portfolio, Preventive Maintenance & Industrial Space/Lease Control', '["Property Portfolio","Facility PM Plans","Space & Lease Register"]'::jsonb, FALSE),
    ('task-workflow',             29, 'Task & Workflow Management',    'Enterprise & Strategy',     'CheckSquare',   'Kanban Boards, Maker-Checker Approvals Queue, SLA Alerts & Team Collaboration', '["Kanban Workspace","Maker-Checker Approvals Queue","SLA Escalation Alerts","Team Collaboration"]'::jsonb, FALSE),
    ('heavy-industry-plants',     30, 'Heavy Industry & Plants',       'Heavy Industry & IIoT',     'Flame',         'Steel & Billet Smelting, Assembly Automation, Furnace Yield & Plant Downtime', '["Steel & Smelting Batches","Assembly Automation","Yield & Scrap Analytics","Furnace Downtime Log"]'::jsonb, FALSE),
    ('industry-40-iiot',          31, 'Industry 4.0 & IIoT',           'Heavy Industry & IIoT',     'Cpu',           'SCADA/PLC Sync, Sensor Telemetry, Predictive Maintenance & Edge Gateways', '["SCADA / PLC Sync","Sensor Telemetry","Predictive Maintenance","Edge Gateways"]'::jsonb, FALSE),
    ('industrial-safety-hse',     32, 'Industrial Safety & HSE',       'Heavy Industry & IIoT',     'HardHat',       'Incident/Hazard Logs, OSHA/ISO 45001 Audits, PPE Issuance & CAPA Tracking', '["Incident & Hazard Log","OSHA / ISO 45001 Audits","PPE Issuance Register","CAPA Actions"]'::jsonb, FALSE),
    ('raw-materials-refining',    33, 'Raw Materials & Refining',      'Heavy Industry & IIoT',     'Layers',        'Ore & Scrap Sourcing, Batch Blending, Quality Assay Lab & Silo Stock Levels', '["Ore & Scrap Sourcing","Batch Blending","Quality Assay Lab","Silo Level Monitor"]'::jsonb, FALSE),
    ('capital-projects-capex',    34, 'Capital Projects & CapEx',      'Heavy Industry & IIoT',     'HardDrive',     'CapEx Proposals, Budget vs Actual Tracking, Civil Works & EPC Contractors', '["CapEx Proposals","Budget vs Actual","Civil Works Progress","EPC Contractors"]'::jsonb, FALSE)
ON CONFLICT (module_key) DO NOTHING;

-- =============================================================================
-- 3. ROLES, RBAC MATRIX & SEEDED USERS
-- =============================================================================

INSERT INTO roles (id, code, name, description)
VALUES
    ('20000000-0000-0000-0000-000000000001', 'SUPER_ADMIN',     'Super Administrator',       'Full unrestricted access across all sister concerns and 34 modules'),
    ('20000000-0000-0000-0000-000000000002', 'GROUP_CFO',       'Group Chief Financial Officer', 'Approval authority across GL, Consolidation, Treasury, NBR Tax, LC, and CapEx'),
    ('20000000-0000-0000-0000-000000000003', 'PLANT_HEAD',      'Plant Head / Director',     'Operational oversight and approvals for Production, Maintenance, HSE, and Heavy Plants'),
    ('20000000-0000-0000-0000-000000000004', 'HR_MANAGER',      'HR & Compliance Manager',   'Full HRM, BD 2023 Payroll, English HR Forms, Welfare, and Attendance management'),
    ('20000000-0000-0000-0000-000000000005', 'MERCHANDISER',    'Senior Merchandiser',       'Commercial Buyer POs, FOB Costing, Tech Packs, TNA, Samples, and LC coordination'),
    ('20000000-0000-0000-0000-000000000006', 'STOREKEEPER',     'Warehouse Storekeeper',     'Inventory SKU/Barcode, Bin Control, GRN receiving, and Gate Pass coordination'),
    ('20000000-0000-0000-0000-000000000007', 'QC_INSPECTOR',    'Quality Control Inspector', 'Shop Floor QC, Assay Lab, ETP readings, and R&D testing records'),
    ('20000000-0000-0000-0000-000000000008', 'LINE_SUPERVISOR', 'Production Line Supervisor','Live Production 9-section hourly output reporting and worker status entry'),
    ('20000000-0000-0000-0000-000000000009', 'AUDITOR',         'Internal & External Auditor','Read-only inspection across all 34 modules, Trial Balance, and Immutable Audit Logs')
ON CONFLICT (code) DO NOTHING;

-- SUPER_ADMIN: full permissions across all 34 modules
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT '20000000-0000-0000-0000-000000000001', module_key, TRUE, TRUE, TRUE, TRUE, TRUE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- AUDITOR: read-only access across all 34 modules
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT '20000000-0000-0000-0000-000000000009', module_key, TRUE, FALSE, FALSE, FALSE, FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- GROUP_CFO: view all; create/edit/approve on financial, tax, treasury, LC, governance, risk, CapEx
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000002',
    module_key,
    TRUE,
    module_key IN ('financial-management','taxation-mushak-nbr','treasury-banking-loans','import-export-lc','corporate-governance','risk-compliance','capital-projects-capex','business-intelligence'),
    module_key IN ('financial-management','taxation-mushak-nbr','treasury-banking-loans','import-export-lc','corporate-governance','risk-compliance','capital-projects-capex'),
    module_key IN ('financial-management','taxation-mushak-nbr','treasury-banking-loans','import-export-lc','supply-chain-procurement','human-capital-hrm','corporate-governance','capital-projects-capex','task-workflow'),
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- PLANT_HEAD: manufacturing, live production, maintenance, heavy industry, IIoT, HSE, raw materials
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000003',
    module_key,
    TRUE,
    module_key IN ('live-production-board','manufacturing-mes','maintenance-utility-etp','subcontracting-job-work','heavy-industry-plants','industry-40-iiot','industrial-safety-hse','raw-materials-refining','security-gate-pass'),
    module_key IN ('live-production-board','manufacturing-mes','maintenance-utility-etp','subcontracting-job-work','heavy-industry-plants','industry-40-iiot','industrial-safety-hse','raw-materials-refining'),
    module_key IN ('live-production-board','manufacturing-mes','maintenance-utility-etp','subcontracting-job-work','heavy-industry-plants','industrial-safety-hse','security-gate-pass','task-workflow'),
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- HR_MANAGER: HRM, Canteen/Medical/Welfare, Security, Safety/HSE, Task/Workflow
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000004',
    module_key,
    module_key IN ('human-capital-hrm','canteen-medical-welfare','security-gate-pass','industrial-safety-hse','task-workflow','live-production-board'),
    module_key IN ('human-capital-hrm','canteen-medical-welfare','industrial-safety-hse'),
    module_key IN ('human-capital-hrm','canteen-medical-welfare'),
    module_key IN ('human-capital-hrm','canteen-medical-welfare'),
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- MERCHANDISER, STOREKEEPER, QC_INSPECTOR, LINE_SUPERVISOR scoped operational permissions
INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000005',
    module_key,
    module_key IN ('commercial-merchandising','import-export-lc','sales-crm','live-production-board','rd-product-lifecycle','subcontracting-job-work','inventory-warehouse'),
    module_key IN ('commercial-merchandising','import-export-lc','sales-crm','rd-product-lifecycle','subcontracting-job-work'),
    module_key IN ('commercial-merchandising','import-export-lc','sales-crm','rd-product-lifecycle'),
    FALSE,
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000006',
    module_key,
    module_key IN ('inventory-warehouse','supply-chain-procurement','security-gate-pass','fleet-logistics','raw-materials-refining'),
    module_key IN ('inventory-warehouse','supply-chain-procurement','security-gate-pass'),
    module_key IN ('inventory-warehouse','security-gate-pass'),
    FALSE,
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000007',
    module_key,
    module_key IN ('live-production-board','manufacturing-mes','rd-product-lifecycle','maintenance-utility-etp','raw-materials-refining','industrial-safety-hse'),
    module_key IN ('manufacturing-mes','rd-product-lifecycle','maintenance-utility-etp','raw-materials-refining'),
    module_key IN ('manufacturing-mes','rd-product-lifecycle','maintenance-utility-etp'),
    FALSE,
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

INSERT INTO role_permissions (role_id, module_key, can_view, can_create, can_edit, can_approve, can_delete)
SELECT
    '20000000-0000-0000-0000-000000000008',
    module_key,
    module_key IN ('live-production-board','manufacturing-mes','maintenance-utility-etp','industrial-safety-hse'),
    module_key IN ('live-production-board','maintenance-utility-etp'),
    module_key IN ('live-production-board'),
    FALSE,
    FALSE
FROM erp_modules
ON CONFLICT (role_id, module_key) DO NOTHING;

-- Seeded Users (default dev password: 'Enterprise@2026' hashed with bcrypt)
INSERT INTO users (id, company_id, role_id, employee_code, full_name, email, password_hash, department)
VALUES
    ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000001', 'EMP-0001', 'Tariqul Rahman',     'admin@enterprise-ltd.com',        crypt('Enterprise@2026', gen_salt('bf', 10)), 'Group IT & Governance'),
    ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000002', 'EMP-0002', 'Farhana Chowdhury',  'cfo@enterprise-ltd.com',          crypt('Enterprise@2026', gen_salt('bf', 10)), 'Group Finance & Treasury'),
    ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000003', 'EMP-0003', 'Mahmudul Hasan',     'plant.head@enterprise-ltd.com',   crypt('Enterprise@2026', gen_salt('bf', 10)), 'Textiles Operations'),
    ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', 'EMP-0004', 'Nusrat Jahan',       'hr.manager@enterprise-ltd.com',   crypt('Enterprise@2026', gen_salt('bf', 10)), 'Human Capital & Compliance'),
    ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000005', 'EMP-0005', 'Kamrul Islam',       'merchandiser@enterprise-ltd.com', crypt('Enterprise@2026', gen_salt('bf', 10)), 'Commercial & Merchandising'),
    ('30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000000', '20000000-0000-0000-0000-000000000009', 'EMP-0006', 'Rezaul Karim',       'auditor@enterprise-ltd.com',      crypt('Enterprise@2026', gen_salt('bf', 10)), 'Internal Audit & Risk')
ON CONFLICT (email) DO NOTHING;

-- =============================================================================
-- 4. CHART OF ACCOUNTS (CORE-10 GL)
-- =============================================================================

INSERT INTO chart_of_accounts (id, company_id, account_code, account_name, account_type, sub_category, normal_balance, is_intercompany, is_control_account)
VALUES
    -- Enterprise Textiles Ltd. (ENT-TEX)
    ('40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '1010', 'Cash & Operating Bank Accounts',      'ASSET',     'Current Assets',        'DEBIT',  FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', '1120', 'Export Accounts Receivable',          'ASSET',     'Current Assets',        'DEBIT',  FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', '1210', 'Raw Cotton, Yarn & Fabric Inventory', 'ASSET',     'Inventory',             'DEBIT',  FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', '1310', 'Inter-Company Due From Affiliates',   'ASSET',     'Inter-Company',         'DEBIT',  TRUE,  FALSE),
    ('40000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', '1590', 'Accumulated Depreciation — Machinery','ASSET',     'Fixed Assets',          'CREDIT', FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000001', '2120', 'BTB LC Payable — Foreign Suppliers',  'LIABILITY', 'Trade Finance',         'CREDIT', FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001', '2210', 'Accrued Payroll & RMG Allowances',    'LIABILITY', 'Current Liabilities',   'CREDIT', FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001', '4010', 'RMG Export Sales Revenue',            'REVENUE',   'Operating Revenue',     'CREDIT', FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000001', '5010', 'Raw Material & Yarn Consumption',     'EXPENSE',   'Cost of Goods Sold',    'DEBIT',  FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001', '5110', 'Direct Labour & Statutory Payroll',   'EXPENSE',   'Manufacturing Overhead','DEBIT',  FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000001', '5410', 'Machinery & Plant Depreciation',      'EXPENSE',   'Depreciation',          'DEBIT',  FALSE, FALSE),

    -- Enterprise Steel & Heavy Ind. (ENT-STL)
    ('40000000-0000-0000-0000-000000000021', '10000000-0000-0000-0000-000000000002', '1010', 'Steel Plant Operating Bank',          'ASSET',     'Current Assets',        'DEBIT',  FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000022', '10000000-0000-0000-0000-000000000002', '2010', 'Utility & Power Accrued Payable',     'LIABILITY', 'Current Liabilities',   'CREDIT', FALSE, FALSE),
    ('40000000-0000-0000-0000-000000000023', '10000000-0000-0000-0000-000000000002', '2310', 'Inter-Company Due To Affiliates',     'LIABILITY', 'Inter-Company',         'CREDIT', TRUE,  FALSE),
    ('40000000-0000-0000-0000-000000000024', '10000000-0000-0000-0000-000000000002', '5210', 'Furnace Smelting & Power Expense',    'EXPENSE',   'Plant Utilities',       'DEBIT',  FALSE, FALSE),

    -- Enterprise Logistics & Port (ENT-LOG)
    ('40000000-0000-0000-0000-000000000031', '10000000-0000-0000-0000-000000000003', '1010', 'Port Logistics Treasury Bank',        'ASSET',     'Current Assets',        'DEBIT',  FALSE, TRUE),
    ('40000000-0000-0000-0000-000000000032', '10000000-0000-0000-0000-000000000003', '5310', 'Port Freight & C&F Customs Expense',  'EXPENSE',   'Logistics Cost',        'DEBIT',  FALSE, FALSE)
ON CONFLICT (company_id, account_code) DO NOTHING;

-- =============================================================================
-- 5. CORE-10 GL: EXACT 8 BALANCED VOUCHERS ($1,120,850.00 DR / $1,120,850.00 CR)
-- =============================================================================
-- Step A: Insert headers as DRAFT so trigger syncs lines first, then transition status.

INSERT INTO gl_vouchers (id, company_id, voucher_no, voucher_type, voucher_date, fiscal_period, currency_code, fx_rate, category, narration, status, is_intercompany, maker_id, checker_id, approver_id)
VALUES
    ('50000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'JV-2026-11402', 'JV', '2026-04-18', '2026-04', 'USD', 120.0000, 'Cost of Goods',     'Monthly Raw Cotton & Combed Yarn Consumption Accrual — Spinning & Knitting', 'DRAFT', FALSE, '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'PV-2026-09841', 'PV', '2026-04-17', '2026-04', 'USD', 120.0000, 'Trade Finance',     'BTB LC Settlement — Imported 30s Combed Yarn Lot #BTB-26-088',               'DRAFT', FALSE, '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'JV-2026-11401', 'JV', '2026-04-16', '2026-04', 'USD', 120.0000, 'Payroll & HR',      'RMG Factory Monthly Payroll & 2023 Statutory Allowance Provision',           'DRAFT', FALSE, '30000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'TV-2026-04210', 'TV', '2026-04-15', '2026-04', 'USD', 120.0000, 'Inter-Company',     'Inter-Company Treasury Working Capital Transfer — Textiles to Steel',        'DRAFT', TRUE,  '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000002', 'JV-2026-11400', 'JV', '2026-04-14', '2026-04', 'USD', 120.0000, 'Plant Utilities',   'Steel Plant Billet Smelting & Captive Power Utility Allocation',             'DRAFT', FALSE, '30000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000003', 'PV-2026-09839', 'PV', '2026-04-13', '2026-04', 'USD', 120.0000, 'Port & Customs',    'Chattogram Port Freight, Demurrage & C&F Customs Duty Settlement',           'DRAFT', FALSE, '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', NULL),
    ('50000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000001', 'JV-2026-11399', 'JV', '2026-04-12', '2026-04', 'USD', 120.0000, 'Fixed Assets',      'Fixed Assets Knitting & Dyeing Machinery Depreciation — Period 04',          'DRAFT', FALSE, '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000001', 'JV-2026-11398', 'JV', '2026-04-11', '2026-04', 'USD', 120.0000, 'Export Revenue',    'Export Realization & EU Buyer Invoice Settlement — HM-Polo-09 Shipment',     'DRAFT', FALSE, '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002')
ON CONFLICT (voucher_no) DO NOTHING;

-- Step B: Insert balanced double-entry lines (Total DR = $1,120,850.00, Total CR = $1,120,850.00)
INSERT INTO gl_voucher_lines (voucher_id, line_no, account_id, cost_center, description, debit_amount, credit_amount, partner_company_id)
VALUES
    -- 1. JV-2026-11402 ($245,000.00)
    ('50000000-0000-0000-0000-000000000001', 1, '40000000-0000-0000-0000-000000000009', 'CC-SPIN-01', 'Raw cotton & yarn consumed in production',       245000.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000001', 2, '40000000-0000-0000-0000-000000000003', 'CC-SPIN-01', 'Inventory relief from Yarn Store Bin A-12',           0.00, 245000.00, NULL),

    -- 2. PV-2026-09841 ($184,500.00)
    ('50000000-0000-0000-0000-000000000002', 1, '40000000-0000-0000-0000-000000000006', 'CC-COMM-01', 'BTB LC liability retirement — Standard Chartered', 184500.00,     0.00, NULL),
    ('50000000-0000-0000-0000-000000000002', 2, '40000000-0000-0000-0000-000000000001', 'CC-TREA-01', 'USD ERQ bank disbursement for BTB LC',                0.00, 184500.00, NULL),

    -- 3. JV-2026-11401 ($162,400.00)
    ('50000000-0000-0000-0000-000000000003', 1, '40000000-0000-0000-0000-000000000010', 'CC-RMG-HR',  'Direct RMG wages, OT & statutory allowances',     162400.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000003', 2, '40000000-0000-0000-0000-000000000007', 'CC-RMG-HR',  'Accrued payroll liability for April 2026',             0.00, 162400.00, NULL),

    -- 4. TV-2026-04210 ($150,000.00 — Inter-Company)
    ('50000000-0000-0000-0000-000000000004', 1, '40000000-0000-0000-0000-000000000004', 'CC-GRP-IC',  'Inter-company loan receivable from ENT-STL',      150000.00,      0.00, '10000000-0000-0000-0000-000000000002'),
    ('50000000-0000-0000-0000-000000000004', 2, '40000000-0000-0000-0000-000000000001', 'CC-GRP-IC',  'Treasury wire transfer to Enterprise Steel',           0.00, 150000.00, '10000000-0000-0000-0000-000000000002'),

    -- 5. JV-2026-11400 ($128,750.00)
    ('50000000-0000-0000-0000-000000000005', 1, '40000000-0000-0000-0000-000000000024', 'CC-STL-FUR', 'Induction furnace power & gas utility cost',      128750.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000005', 2, '40000000-0000-0000-0000-000000000022', 'CC-STL-FUR', 'Utility supplier accrual — PDB & Gas Co.',             0.00, 128750.00, NULL),

    -- 6. PV-2026-09839 ($96,200.00)
    ('50000000-0000-0000-0000-000000000006', 1, '40000000-0000-0000-0000-000000000032', 'CC-LOG-PRT', 'Container freight & Chattogram customs duty',      96200.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000006', 2, '40000000-0000-0000-0000-000000000031', 'CC-LOG-PRT', 'Bank payment to C&F clearing agent',                   0.00,  96200.00, NULL),

    -- 7. JV-2026-11399 ($84,000.00)
    ('50000000-0000-0000-0000-000000000007', 1, '40000000-0000-0000-0000-000000000011', 'CC-FA-TEX',  'Monthly straight-line machinery depreciation',     84000.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000007', 2, '40000000-0000-0000-0000-000000000005', 'CC-FA-TEX',  'Accumulated depreciation reserve — Plant',             0.00,  84000.00, NULL),

    -- 8. JV-2026-11398 ($70,000.00)
    ('50000000-0000-0000-0000-000000000008', 1, '40000000-0000-0000-0000-000000000002', 'CC-EXP-EU',  'Export receivable recognized — HM-Polo-09',        70000.00,      0.00, NULL),
    ('50000000-0000-0000-0000-000000000008', 2, '40000000-0000-0000-0000-000000000008', 'CC-EXP-EU',  'Export sales revenue — EU Buyer Lot #41',              0.00,  70000.00, NULL)
ON CONFLICT (voucher_id, line_no) DO NOTHING;

-- Step C: Transition balanced vouchers through Maker-Checker states
UPDATE gl_vouchers SET status = 'POSTED',   checked_at = NOW() - INTERVAL '2 hours', approved_at = NOW() - INTERVAL '1 hour', posted_at = NOW() WHERE voucher_no IN ('JV-2026-11402','PV-2026-09841','JV-2026-11401','TV-2026-04210','JV-2026-11399','JV-2026-11398') AND status = 'DRAFT';
UPDATE gl_vouchers SET status = 'APPROVED', checked_at = NOW() - INTERVAL '2 hours', approved_at = NOW() - INTERVAL '1 hour' WHERE voucher_no = 'JV-2026-11400' AND status = 'DRAFT';
UPDATE gl_vouchers SET status = 'CHECKED',  checked_at = NOW() - INTERVAL '1 hour' WHERE voucher_no = 'PV-2026-09839' AND status = 'DRAFT';

-- Seed Group Consolidated KPI Snapshot (CORE-10 Header KPIs)
INSERT INTO gl_kpi_snapshots (company_id, snapshot_date, gl_assets_usd, total_transactions, trial_balance_status, net_cash_flow_ytd_usd, reconciliation_pct)
VALUES
    ('10000000-0000-0000-0000-000000000000', '2026-04-18', 48200000.00, 142450, 'Balanced', 531200000.00, 99.85),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 24600000.00,  78210, 'Balanced', 284500000.00, 99.91),
    ('10000000-0000-0000-0000-000000000002', '2026-04-18', 15400000.00,  41120, 'Balanced', 162300000.00, 99.78),
    ('10000000-0000-0000-0000-000000000003', '2026-04-18',  8200000.00,  23120, 'Balanced',  84400000.00, 99.82)
ON CONFLICT (company_id, snapshot_date) DO NOTHING;

-- Inter-Company Elimination Record
INSERT INTO intercompany_transactions (reference_no, from_company_id, to_company_id, transaction_date, description, transfer_price_usd, elimination_status, approval_status)
VALUES
    ('IC-2026-0041', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', '2026-04-15', 'Working capital treasury advance & steel fabrication transfer', 150000.00, 'ELIMINATED', 'POSTED')
ON CONFLICT (reference_no) DO NOTHING;

-- =============================================================================
-- 6. BANGLADESH RMG LABOUR LAW POLICIES (2023 GAZETTE DEFAULT vs 2018 LEGACY)
-- =============================================================================

INSERT INTO hr_labour_policies (
    id, policy_code, policy_name, gazette_year,
    basic_salary_bdt, house_rent_pct, house_rent_bdt,
    medical_allowance_bdt, conveyance_bdt, food_allowance_bdt,
    statutory_min_gross_bdt, ot_divisor_hours, ot_multiplier,
    attendance_bonus_bdt, maternity_leave_days, maternity_pre_days, maternity_post_days,
    is_default, is_active
)
VALUES
    ('60000000-0000-0000-0000-000000000001', 'BD_RMG_2023', 'Bangladesh RMG Minimum Wage Gazette 2023 (Current Default)', 2023,
     6700.00, 50.00, 3350.00, 750.00, 450.00, 1250.00, 12500.00, 208.00, 2.00, 1000.00, 120, 60, 60, TRUE, TRUE),
    ('60000000-0000-0000-0000-000000000002', 'BD_RMG_2018', 'Bangladesh RMG Minimum Wage Gazette 2018 (Legacy Benchmark)', 2018,
     4100.00, 40.00, 1640.00, 600.00, 350.00,  900.00,  8000.00, 208.00, 2.00,  500.00, 112, 56, 56, FALSE, TRUE)
ON CONFLICT (policy_code) DO NOTHING;

-- Seeded RMG & Industrial Employees
INSERT INTO employees (id, company_id, employee_code, barcode_uid, full_name, designation, department, production_section, grade_code, join_date, nid_number, blood_group, phone, email, basic_salary_bdt, house_rent_bdt, medical_allowance_bdt, conveyance_bdt, food_allowance_bdt)
VALUES
    ('61000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'TEX-1001', 'HID-TEX-1001', 'Salma Akter',        'Senior Sewing Operator',  'Production', 'SEWING',        'G3', '2022-03-10', '1995482910384', 'O+',  '+8801711001001', 'salma.akter@enterprise-ltd.com',   7800.00, 3900.00, 750.00, 450.00, 1250.00),
    ('61000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'TEX-1002', 'HID-TEX-1002', 'Rashedul Islam',     'Junior Sewing Operator',  'Production', 'SEWING',        'G4', '2024-01-15', '1998482910385', 'B+',  '+8801711001002', 'rashedul.i@enterprise-ltd.com',    6700.00, 3350.00, 750.00, 450.00, 1250.00),
    ('61000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'TEX-1003', 'HID-TEX-1003', 'Momena Begum',       'Master Cutting Operator', 'Production', 'CUTTING',       'G2', '2021-06-01', '1993482910386', 'A+',  '+8801711001003', 'momena.b@enterprise-ltd.com',      8400.00, 4200.00, 750.00, 450.00, 1250.00),
    ('61000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', 'TEX-1004', 'HID-TEX-1004', 'Sohel Mia',          'Knitting Technician',     'Production', 'KNITTING',      'G3', '2023-02-20', '1996482910387', 'AB+', '+8801711001004', 'sohel.mia@enterprise-ltd.com',     7200.00, 3600.00, 750.00, 450.00, 1250.00),
    ('61000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000001', 'TEX-1005', 'HID-TEX-1005', 'Taslima Khatun',     'Quality Finishing Lead',  'Production', 'FINISHING',     'G2', '2020-09-12', '1992482910388', 'O-',  '+8801711001005', 'taslima.k@enterprise-ltd.com',     8000.00, 4000.00, 750.00, 450.00, 1250.00),
    ('61000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000002', 'STL-2001', 'HID-STL-2001', 'Jahangir Alam',      'Furnace Shift Engineer',  'Smelting',   NULL,            'E2', '2021-11-05', '1990482910389', 'A-',  '+8801711002001', 'jahangir.a@enterprise-ltd.com',   24000.00,12000.00,1500.00,1000.00, 2000.00)
ON CONFLICT (employee_code) DO NOTHING;

-- Sample Issued English HR Forms
INSERT INTO hr_issued_forms (company_id, reference_no, employee_id, form_type, subject, body_content, effective_date, status, issued_by, approved_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'HRF-2026-001', '61000000-0000-0000-0000-000000000001', 'SALARY_CERTIFICATE', 'Monthly Salary & Statutory Breakdown Certificate', 'This is to certify that Ms. Salma Akter (ID: TEX-1001) is employed as Senior Sewing Operator under the 2023 Bangladesh RMG Wage Structure.', '2026-04-15', 'APPROVED', '30000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', 'HRF-2026-002', '61000000-0000-0000-0000-000000000002', 'APPOINTMENT_LETTER', 'Confirmed Appointment Letter — Grade 4 Operator',  'We are pleased to confirm the appointment of Mr. Rashedul Islam (ID: TEX-1002) with statutory minimum gross of 12,500 BDT plus overtime and attendance bonus.', '2026-04-01', 'POSTED',   '30000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000003')
ON CONFLICT (reference_no) DO NOTHING;

-- =============================================================================
-- 7. MODULE 03: 9 PRODUCTION SECTIONS, STYLES & HOURLY LOGS
-- =============================================================================

INSERT INTO production_sections (section_code, section_name, uom, sort_order, default_smv)
VALUES
    ('SPINNING',      'Spinning',      'kg',  1, 4.50),
    ('KNITTING',      'Knitting',      'kg',  2, 6.00),
    ('DYEING',        'Dyeing',        'kg',  3, 8.20),
    ('CUTTING',       'Cutting',       'pcs', 4, 3.40),
    ('PRINTING',      'Printing',      'pcs', 5, 4.10),
    ('EMBROIDERY',    'Embroidery',    'pcs', 6, 5.50),
    ('SEWING',        'Sewing',        'pcs', 7, 14.20),
    ('FINISHING',     'Finishing',     'pcs', 8, 4.80),
    ('WORKER_HOURLY', 'Worker Hourly', 'pcs', 9, 12.00)
ON CONFLICT (section_code) DO NOTHING;

INSERT INTO production_styles (id, company_id, style_code, style_name, buyer_name, season, smv, hourly_target, order_qty, fob_price_usd, status)
VALUES
    ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'HM-Polo-09',       'Classic Pique Polo Shirt',        'H&M Europe AB',        'SS-2026', 12.50, 120, 45000,  6.85, 'IN_PRODUCTION'),
    ('70000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'ZR-Denim-03',      'Relaxed Tapered Selvedge Denim',  'Inditex / Zara Spain', 'AW-2026', 22.40,  85, 32000, 13.40, 'IN_PRODUCTION'),
    ('70000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'Nordic Hoodie-v2', 'Heavy Brushed Fleece Hoodie v2',  'Nordic Apparel Group', 'AW-2026', 18.60, 100, 28000, 11.20, 'IN_PRODUCTION')
ON CONFLICT (style_code) DO NOTHING;

-- Sample 8-hour logs demonstrating GREEN (>=90%), AMBER (75-89%), RED (<75%), LEAVE & INACTIVE
INSERT INTO production_hourly_logs (company_id, production_date, section_code, line_no, worker_id, worker_name, style_id, attendance_status, downtime_reason, smv, hourly_target, h1, h2, h3, h4, h5, h6, h7, h8, reported_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'SEWING',        'Line-01', '61000000-0000-0000-0000-000000000001', 'Salma Akter',    '70000000-0000-0000-0000-000000000001', 'PRESENT',  NULL,                    12.50, 120, 118, 122, 115, 120, 116, 119, 121, 114, '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'SEWING',        'Line-01', '61000000-0000-0000-0000-000000000002', 'Rashedul Islam', '70000000-0000-0000-0000-000000000002', 'PRESENT',  NULL,                    22.40,  85,  72,  70,  68,  74,  69,  71,  68,  70, '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'CUTTING',       'Cut-02',  '61000000-0000-0000-0000-000000000003', 'Momena Begum',   '70000000-0000-0000-0000-000000000001', 'PRESENT',  NULL,                     3.40, 220, 215, 224, 218, 220, 210, 225, 218, 212, '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'KNITTING',      'Knt-04',  '61000000-0000-0000-0000-000000000004', 'Sohel Mia',      '70000000-0000-0000-0000-000000000003', 'INACTIVE', 'Needle Breakage / PM',   6.00,  45,  42,  40,  12,   0,  38,  41,  40,  39, '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'FINISHING',     'Fin-01',  '61000000-0000-0000-0000-000000000005', 'Taslima Khatun', '70000000-0000-0000-0000-000000000003', 'LEAVE',    'Approved Medical Leave', 4.80, 150,   0,   0,   0,   0,   0,   0,   0,   0, '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', '2026-04-18', 'WORKER_HOURLY', 'Line-01', '61000000-0000-0000-0000-000000000001', 'Salma Akter',    '70000000-0000-0000-0000-000000000001', 'PRESENT',  NULL,                    12.50, 120, 118, 120, 116, 122, 119, 121, 117, 120, '30000000-0000-0000-0000-000000000003');

-- =============================================================================
-- 8. PRINT STUDIO PROFILES, ATTACHMENTS & OPERATIONAL SAMPLES
-- =============================================================================

INSERT INTO printer_profiles (company_id, profile_code, profile_name, paper_format, width_mm, height_mm, dpi, orientation, css_page_rule, is_default)
VALUES
    ('10000000-0000-0000-0000-000000000000', 'PRT-CR80',    'CR80 PVC Employee ID Card (300 DPI)', 'CR80_PVC_ID',     85.60,  53.98, 300, 'LANDSCAPE', '@page { size: 85.6mm 53.98mm; margin: 0; }', FALSE),
    ('10000000-0000-0000-0000-000000000000', 'PRT-A4',      'A4 Portrait — HR Forms & Vouchers',   'A4_PORTRAIT',    210.00, 297.00, 300, 'PORTRAIT',  '@page { size: A4 portrait; margin: 12mm; }', TRUE),
    ('10000000-0000-0000-0000-000000000000', 'PRT-LEGAL',   'Legal Landscape — Registers & GL',    'LEGAL_LANDSCAPE',355.60, 215.90, 300, 'LANDSCAPE', '@page { size: legal landscape; margin: 10mm; }', FALSE),
    ('10000000-0000-0000-0000-000000000000', 'PRT-POS80',   '80mm Thermal Gate Pass & Receipt',    'THERMAL_80MM',    80.00, 200.00, 203, 'PORTRAIT',  '@page { size: 80mm auto; margin: 2mm; }', FALSE),
    ('10000000-0000-0000-0000-000000000000', 'PRT-BAR5025', '50x25mm SKU & Carton Barcode Label',  'BARCODE_50X25MM', 50.00,  25.00, 300, 'LANDSCAPE', '@page { size: 50mm 25mm; margin: 1mm; }', FALSE)
ON CONFLICT (profile_code) DO NOTHING;

INSERT INTO attachments (company_id, module_key, record_id, file_name, file_url, mime_type, file_size_bytes, uploaded_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'financial-management', 'JV-2026-11402', 'Yarn_Consumption_Requisition_Apr2026.pdf', '/uploads/Yarn_Consumption_Requisition_Apr2026.pdf', 'application/pdf', 248320, '30000000-0000-0000-0000-000000000001'),
    ('10000000-0000-0000-0000-000000000001', 'financial-management', 'PV-2026-09841', 'SCB_BTB_LC_Settlement_Advice.pdf',         '/uploads/SCB_BTB_LC_Settlement_Advice.pdf',         'application/pdf', 182450, '30000000-0000-0000-0000-000000000002'),
    ('10000000-0000-0000-0000-000000000001', 'import-export-lc',     'MLC-2026-0812','HM_Master_LC_SWIFT_MT700.pdf',             '/uploads/HM_Master_LC_SWIFT_MT700.pdf',             'application/pdf', 412900, '30000000-0000-0000-0000-000000000005');

INSERT INTO nbr_tax_mushak_records (company_id, challan_no, form_type, tax_period, counterparty_name, counterparty_bin, taxable_amount_bdt, vat_tax_amount_bdt, filing_date, status, maker_id, approver_id)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'M63-2026-04101', 'MUSHAK_6_3',     '2026-04', 'Bengal Packaging Accessories Ltd.', '001884210-0102', 4500000.00, 675000.00, '2026-04-15', 'POSTED',   '30000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002'),
    ('10000000-0000-0000-0000-000000000002', 'M91-2026-04002', 'MUSHAK_9_1_VAT', '2026-04', 'NBR Large Taxpayers Unit (LTU)',    '000000000-0001',18200000.00,2730000.00, '2026-04-14', 'APPROVED', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002')
ON CONFLICT (challan_no) DO NOTHING;

INSERT INTO treasury_instruments (company_id, instrument_no, instrument_type, bank_name, branch_name, currency_code, principal_amount, interest_rate_pct, issue_date, maturity_date, status, maker_id, approver_id)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'EDF-2026-0192', 'EDF', 'Standard Chartered Bank', 'Gulshan Corporate', 'USD', 420000.00, 4.50, '2026-03-01', '2026-08-28', 'POSTED',   '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
    ('10000000-0000-0000-0000-000000000002', 'LTR-2026-0408', 'LTR', 'HSBC Bangladesh',         'Agrabad Branch',    'USD', 310000.00, 9.25, '2026-03-15', '2026-06-15', 'APPROVED', '30000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002')
ON CONFLICT (instrument_no) DO NOTHING;

INSERT INTO commercial_orders (company_id, po_number, buyer_name, style_id, order_qty, fob_unit_usd, shipment_date, tna_status, approval_status, merchandiser_id)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'PO-HM-2026-8841', 'H&M Europe AB',        '70000000-0000-0000-0000-000000000001', 45000,  6.85, '2026-06-15', 'ON_TRACK', 'APPROVED', '30000000-0000-0000-0000-000000000005'),
    ('10000000-0000-0000-0000-000000000001', 'PO-ZR-2026-5519', 'Inditex / Zara Spain', '70000000-0000-0000-0000-000000000002', 32000, 13.40, '2026-07-05', 'ON_TRACK', 'POSTED',   '30000000-0000-0000-0000-000000000005')
ON CONFLICT (po_number) DO NOTHING;

INSERT INTO lc_documents (company_id, lc_number, doc_type, issuing_bank, beneficiary_name, currency_code, amount_usd, issue_date, expiry_date, port_of_loading, port_of_discharge, status, maker_id, approver_id)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'MLC-2026-0812', 'MASTER_LC', 'Nordea Bank Sweden',      'Enterprise Textiles Ltd.',       'USD', 308250.00, '2026-03-10', '2026-07-20', 'Chattogram Seaport', 'Gothenburg Port', 'POSTED',   '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000002'),
    ('10000000-0000-0000-0000-000000000001', 'BTB-2026-0088', 'BTB_LC',    'Standard Chartered Bank', 'Vardhman Combed Yarns Pvt Ltd.', 'USD', 184500.00, '2026-03-18', '2026-06-10', 'Nhava Sheva Port',   'Chattogram Seaport','POSTED', '30000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000002')
ON CONFLICT (lc_number) DO NOTHING;

INSERT INTO security_gate_passes (company_id, pass_no, pass_type, barcode_uid, holder_name, vehicle_reg_no, purpose_or_items, shift_name, status, created_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'RGP-2026-0418', 'RGP',     'GP-BC-0418', 'Sajib Engineering Works', 'DM-TA-14-8821', '2x Juki Overlock Servo Motors sent for rewinding', 'DAY_SHIFT', 'OPEN',        '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000003', 'VGP-2026-0922', 'VEHICLE', 'GP-BC-0922', 'Karim Container Lines',   'CTG-DA-11-4092','40ft Export Container #MSKU-9048120 Gate-Out',     'DAY_SHIFT', 'CHECKED_OUT', '30000000-0000-0000-0000-000000000001')
ON CONFLICT (pass_no) DO NOTHING;

INSERT INTO maintenance_utility_etp (company_id, log_code, category, asset_name, etp_ph, etp_cod_mg_l, etp_bod_mg_l, reading_notes, severity, status, logged_by)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'ETP-2026-0418-AM', 'WTP_ETP',         'Biological ETP Plant — Discharge Outlet', 7.15, 112.00, 28.50, 'All DoE discharge parameters well within permissible limits', 'NORMAL',  'COMPLIANT',   '30000000-0000-0000-0000-000000000003'),
    ('10000000-0000-0000-0000-000000000001', 'BLR-2026-0418-01', 'BOILER_STEAM',    '6-Ton Gas Fired Steam Boiler #02',        NULL, NULL,   NULL,  'Operating pressure 8.2 bar; feedwater TDS 42 ppm',             'NORMAL',  'COMPLIANT',   '30000000-0000-0000-0000-000000000003')
ON CONFLICT (log_code) DO NOTHING;

INSERT INTO inventory_items (company_id, sku_code, barcode_uid, item_name, category, warehouse_site, bin_location, uom, valuation_method, qty_on_hand, reorder_level, unit_cost_usd)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'SKU-YRN-30C', '8941000001001', '30s Combed Compact Cotton Yarn',   'Raw Yarn',      'Gazipur Yarn Store',    'BIN-A12', 'kg',  'FIFO',         42500.00, 10000.00,  3.4500),
    ('10000000-0000-0000-0000-000000000001', 'SKU-FAB-PIQ', '8941000001002', '210 GSM Cotton Pique Dyed Fabric', 'Finished Fabric','Gazipur Fabric Store',  'BIN-F04', 'kg',  'WEIGHTED_AVG', 18400.00,  4000.00,  5.9000),
    ('10000000-0000-0000-0000-000000000002', 'SKU-STL-BLT', '8941000002001', 'Grade 500W MS Steel Billets',      'Heavy Metals',  'Sitakunda Yard 1',      'BAY-S01', 'mt',  'FIFO',          1450.00,   300.00,540.0000)
ON CONFLICT (sku_code) DO NOTHING;

INSERT INTO printer_profiles (company_id, profile_code, profile_name, paper_format, width_mm, height_mm, dpi, orientation, css_page_rule, is_default)
VALUES
    ('10000000-0000-0000-0000-000000000000', 'PRT-BAR3825', '38x25mm Retail Hangtag Barcode Label', 'BARCODE_38X25MM', 38.00, 25.00, 300, 'LANDSCAPE', '@page { size: 38mm 25mm; margin: 1mm; }', FALSE)
ON CONFLICT (profile_code) DO NOTHING;

-- Dual-Mode Selling: Parent Styles & Child Variants (Base UoM = PCS, WH-BULK vs SR-RETAIL)
INSERT INTO products (id, company_id, style_code, name, category, mrp, wholesale_price, dealer_price, pack_ratio)
VALUES
    ('82000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'HM-Polo-09',       'Classic Pique Polo Shirt',       'Knitwear', 18.00, 11.50,  9.80, '{"S":2,"M":4,"L":4,"XL":2}'::jsonb),
    ('82000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'ZR-Denim-03',      'Relaxed Tapered Selvedge Denim', 'Denim',    34.00, 22.00, 19.25, '{"S":2,"M":4,"L":4,"XL":2}'::jsonb),
    ('82000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001', 'Nordic Hoodie-v2', 'Heavy Brushed Fleece Hoodie v2', 'Outerwear',29.00, 18.50, 16.00, '{"S":2,"M":4,"L":4,"XL":2}'::jsonb)
ON CONFLICT (style_code) DO NOTHING;

INSERT INTO product_variants (product_id, sku, barcode, size, color, stock_by_location)
VALUES
    ('82000000-0000-0000-0000-000000000001', 'HMP09-NVY-S',  '8942001001011', 'S',  'Navy',     '{"WH-BULK":480,"SR-RETAIL":24}'::jsonb),
    ('82000000-0000-0000-0000-000000000001', 'HMP09-NVY-M',  '8942001001028', 'M',  'Navy',     '{"WH-BULK":720,"SR-RETAIL":36}'::jsonb),
    ('82000000-0000-0000-0000-000000000001', 'HMP09-NVY-L',  '8942001001035', 'L',  'Navy',     '{"WH-BULK":640,"SR-RETAIL":32}'::jsonb),
    ('82000000-0000-0000-0000-000000000001', 'HMP09-NVY-XL', '8942001001042', 'XL', 'Navy',     '{"WH-BULK":360,"SR-RETAIL":18}'::jsonb),
    ('82000000-0000-0000-0000-000000000002', 'ZRD03-IND-S',  '8942002002018', 'S',  'Indigo',   '{"WH-BULK":300,"SR-RETAIL":15}'::jsonb),
    ('82000000-0000-0000-0000-000000000002', 'ZRD03-IND-M',  '8942002002025', 'M',  'Indigo',   '{"WH-BULK":520,"SR-RETAIL":28}'::jsonb),
    ('82000000-0000-0000-0000-000000000002', 'ZRD03-IND-L',  '8942002002032', 'L',  'Indigo',   '{"WH-BULK":480,"SR-RETAIL":25}'::jsonb),
    ('82000000-0000-0000-0000-000000000002', 'ZRD03-IND-XL', '8942002002049', 'XL', 'Indigo',   '{"WH-BULK":240,"SR-RETAIL":12}'::jsonb),
    ('82000000-0000-0000-0000-000000000003', 'NHV2-CHR-S',   '8942003003015', 'S',  'Charcoal', '{"WH-BULK":280,"SR-RETAIL":14}'::jsonb),
    ('82000000-0000-0000-0000-000000000003', 'NHV2-CHR-M',   '8942003003022', 'M',  'Charcoal', '{"WH-BULK":440,"SR-RETAIL":22}'::jsonb),
    ('82000000-0000-0000-0000-000000000003', 'NHV2-CHR-L',   '8942003003039', 'L',  'Charcoal', '{"WH-BULK":420,"SR-RETAIL":20}'::jsonb),
    ('82000000-0000-0000-0000-000000000003', 'NHV2-CHR-XL',  '8942003003046', 'XL', 'Charcoal', '{"WH-BULK":220,"SR-RETAIL":10}'::jsonb)
ON CONFLICT (sku) DO NOTHING;

INSERT INTO dealers (company_id, dealer_code, dealer_name, tier, credit_limit_usd, current_balance_usd)
VALUES
    ('10000000-0000-0000-0000-000000000001', 'DLR-DHK-01', 'Dhaka Metro Apparel Distributors', 'DEALER',    25000.00,  8400.00),
    ('10000000-0000-0000-0000-000000000001', 'DLR-CTG-02', 'Chattogram Port Trade House',      'DEALER',    15000.00, 12900.00),
    ('10000000-0000-0000-0000-000000000001', 'WHL-SYL-03', 'Sylhet Grand Wholesale Mart',      'WHOLESALE', 40000.00,  5000.00)
ON CONFLICT (dealer_code) DO NOTHING;

-- Initial Immutable Audit Log Entry
INSERT INTO audit_logs (company_id, user_id, ip_address, module_key, entity_type, entity_id, action, old_data, new_data)
VALUES
    ('10000000-0000-0000-0000-000000000000', '30000000-0000-0000-0000-000000000001', '127.0.0.1', 'it-system-admin', 'DATABASE_BOOTSTRAP', 'SEED_V1', 'SEED_INITIALIZED', NULL, '{"vouchers":8,"total_dr_usd":1120850.00,"total_cr_usd":1120850.00,"modules":34,"roles":9}'::jsonb);

COMMIT;
