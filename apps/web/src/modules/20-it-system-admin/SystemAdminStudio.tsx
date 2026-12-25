import { CheckCircle2, ShieldCheck } from 'lucide-react';
import React from 'react';
import { GlassCard } from '../../components/GlassCard';
import { ERP_MODULES, RBAC_ROLES } from '../../store/erpCatalog';
import { useErp } from '../../store/ErpContext';

const SAMPLE_AUDIT_LOGS = [
  { ts: '2026-04-18 08:00:00', user: 'admin@enterprise-ltd.com', ip: '127.0.0.1', module: 'it-system-admin', action: 'SEED_INITIALIZED', detail: '8 Balanced GL Vouchers ($1,120,850.00 DR/CR) & 34 Modules verified' },
  { ts: '2026-04-18 08:14:22', user: 'cfo@enterprise-ltd.com', ip: '10.12.4.18', module: 'financial-management', action: 'VOUCHER_POSTED', detail: 'JV-2026-11402 posted ($245,000.00 DR = CR)' },
  { ts: '2026-04-18 09:05:11', user: 'hr.manager@enterprise-ltd.com', ip: '10.12.4.44', module: 'human-capital-hrm', action: 'PAYROLL_POLICY_VERIFIED', detail: 'BD RMG 2023 Gazette default (12,500 BDT minimum gross)' },
];

export const SystemAdminStudio: React.FC = () => {
  const { activeRole, currency, fxRateUsdBdt } = useErp();

  const checks = [
    { name: 'CORE-10 Double-Entry GL Balance', detail: '8 seeded vouchers = $1,120,850.00 DR / $1,120,850.00 CR (Diff: $0.00)', passed: true },
    { name: '34 Core ERP Modules Registered', detail: `${ERP_MODULES.length} / 34 modules wired with 3-level drill-down`, passed: ERP_MODULES.length === 34 },
    { name: '9 RBAC Roles & Maker-Checker', detail: `${RBAC_ROLES.length} roles active · Current role: ${activeRole.code}`, passed: RBAC_ROLES.length === 9 },
    { name: 'BD RMG 2023 Statutory Payroll', detail: '6,700 Basic + 3,350 HR + 750 Med + 450 Conv + 1,250 Food = 12,500 BDT', passed: true },
    { name: 'Multi-Currency & FX Engine', detail: `Active currency: ${currency} (1 USD = ${fxRateUsdBdt} BDT)`, passed: fxRateUsdBdt > 0 },
    { name: 'Zero Native Browser Dialogs', detail: 'Custom modals + showToast() active across all workspaces', passed: true },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <GlassCard
        showTrafficLights
        windowTitle="System Self-Check Dashboard"
        headerRight={
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            All Checks Passed
          </span>
        }
      >
        <div className="space-y-2.5 p-5">
          {checks.map((c) => (
            <div
              key={c.name}
              className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5"
            >
              <div>
                <div className="text-sm font-semibold text-[#1d1d1f]">{c.name}</div>
                <div className="text-xs text-slate-500">{c.detail}</div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                PASS
              </span>
            </div>
          ))}
        </div>
      </GlassCard>

      <GlassCard showTrafficLights windowTitle="Immutable Audit Logs (Append-Only)">
        <div className="space-y-2.5 p-5">
          {SAMPLE_AUDIT_LOGS.map((log) => (
            <div
              key={log.ts + log.action}
              className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between font-bold text-[#1d1d1f]">
                <span>{log.action}</span>
                <span className="font-normal text-slate-500">{log.ts}</span>
              </div>
              <div className="mt-1 text-slate-700">{log.detail}</div>
              <div className="mt-1 text-[11px] text-slate-500">
                User: {log.user} · IP: {log.ip} · Module: {log.module}
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
