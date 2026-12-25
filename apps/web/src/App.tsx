import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Briefcase,
  Building,
  Building2,
  CheckCircle2,
  CheckSquare,
  ChevronRight,
  Cpu,
  Factory,
  FileText,
  Flame,
  FlaskConical,
  FolderKanban,
  Globe,
  HardDrive,
  HardHat,
  Headphones,
  HeartPulse,
  Landmark,
  Layers,
  Leaf,
  MapPin,
  Megaphone,
  Navigation,
  Package,
  Receipt,
  Repeat,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { GenericModuleStudio } from './components/GenericModuleStudio';
import { GlassCard } from './components/GlassCard';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { LoginModal } from './components/LoginModal';
import { ConfirmModalHost } from './components/Modal';
import { PrintStudioModal } from './components/PrintStudioModal';
import { ToastContainer } from './components/ToastContainer';
import { TopNavBar } from './components/TopNavBar';
import { Core10GlWorkspace } from './modules/01-financial-management/Core10GlWorkspace';
import { HrmPayrollStudio } from './modules/02-human-capital-hrm/HrmPayrollStudio';
import { LiveProductionBoard } from './modules/03-live-production-board/LiveProductionBoard';
import { NbrMushakStudio } from './modules/04-taxation-mushak-nbr/NbrMushakStudio';
import { TreasuryBankingStudio } from './modules/05-treasury-banking-loans/TreasuryBankingStudio';
import { CommercialFobStudio } from './modules/06-commercial-merchandising/CommercialFobStudio';
import { SecurityGatePassStudio } from './modules/07-security-gate-pass/SecurityGatePassStudio';
import { MaintenanceEtpStudio } from './modules/09-maintenance-utility-etp/MaintenanceEtpStudio';
import { ProcurementStudio } from './modules/11-supply-chain-procurement/ProcurementStudio';
import { InventoryWmsStudio } from './modules/12-inventory-warehouse/InventoryWmsStudio';
import { DualModeSalesStudio } from './modules/14-sales-crm/DualModeSalesStudio';
import { ImportExportLcStudio } from './modules/15-import-export-lc/ImportExportLcStudio';
import { SystemAdminStudio } from './modules/20-it-system-admin/SystemAdminStudio';
import { HeavyIndustryPlantsStudio } from './modules/30-heavy-industry-plants/HeavyIndustryPlantsStudio';
import { DOMAIN_GROUPS, ERP_MODULES, ErpModuleMeta } from './store/erpCatalog';
import { ErpProvider, useErp } from './store/ErpContext';
import { formatMoney } from './utils/currency';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  Landmark,
  Users,
  Activity,
  Receipt,
  Building2,
  ShoppingBag,
  ShieldCheck,
  HeartPulse,
  Wrench,
  Repeat,
  Truck,
  Package,
  Factory,
  Briefcase,
  Globe,
  Scale,
  FolderKanban,
  BarChart3,
  AlertTriangle,
  Settings,
  Headphones,
  FlaskConical,
  Megaphone,
  Navigation,
  MapPin,
  FileText,
  Leaf,
  Building,
  CheckSquare,
  Flame,
  Cpu,
  HardHat,
  Layers,
  HardDrive,
};

function ModuleIcon({ name, className }: { name: string; className?: string }) {
  const IconComp = ICON_MAP[name] || Landmark;
  return <IconComp className={className || 'h-5 w-5'} />;
}

const ErpShell: React.FC = () => {
  const {
    activeCompany,
    currency,
    fxRateUsdBdt,
    activeRole,
    selectedModule,
    selectedSubmodule,
    openDashboard,
    openModule,
    openSubmodule,
    showToast,
  } = useErp();

  const [domainFilter, setDomainFilter] = useState<string>('All Domains');
  const [printStudioOpen, setPrintStudioOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const visibleModules = useMemo(() => {
    if (domainFilter === 'All Domains') return ERP_MODULES;
    return ERP_MODULES.filter((m) => m.domain === domainFilter);
  }, [domainFilter]);

  // CORE-10 Executive KPI Strip (scoped to selected sister concern)
  const kpiScale = activeCompany.isGroup
    ? 1
    : activeCompany.code === 'ENT-TEX'
      ? 0.51
      : activeCompany.code === 'ENT-STL'
        ? 0.32
        : 0.17;

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#1d1d1f]">
      <TopNavBar
        onOpenPrintStudio={() => setPrintStudioOpen(true)}
        onOpenLogin={() => setLoginOpen(true)}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        {/* Breadcrumb Navigation (3-Level Drill-Down Indicator) */}
        <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
          <button
            type="button"
            onClick={openDashboard}
            className={`rounded-lg px-2 py-1 transition ${
              !selectedModule ? 'bg-white font-semibold text-[#1d1d1f] shadow-sm' : 'hover:text-[#0071e3]'
            }`}
          >
            Main Dashboard (34 Modules)
          </button>

          {selectedModule && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <button
                type="button"
                onClick={() => openModule(selectedModule.key)}
                className={`rounded-lg px-2 py-1 transition ${
                  !selectedSubmodule
                    ? 'bg-white font-semibold text-[#1d1d1f] shadow-sm'
                    : 'hover:text-[#0071e3]'
                }`}
              >
                #{selectedModule.number} {selectedModule.name}
              </button>
            </>
          )}

          {selectedModule && selectedSubmodule && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="rounded-lg bg-[#0071e3]/10 px-2.5 py-1 font-semibold text-[#0071e3]">
                {selectedSubmodule}
              </span>
            </>
          )}
        </nav>

        {/* LEVEL 1: MAIN DASHBOARD (34 CORE MODULE CARDS) */}
        {!selectedModule && (
          <div className="space-y-6">
            {/* Executive CORE-10 KPI Strip */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <GlassCard className="p-4">
                <div className="text-xs font-medium text-slate-500">GL Assets</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1d1d1f]">
                  {formatMoney(48_200_000 * kpiScale, currency, fxRateUsdBdt, true)}
                </div>
                <div className="mt-1 text-[11px] font-medium text-emerald-600">
                  {activeCompany.code} · Audited
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="text-xs font-medium text-slate-500">Total Transactions</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1d1d1f]">
                  {Math.round(142_450 * kpiScale).toLocaleString('en-US')}
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-500">
                  FY 2026 Ledger Entries
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="text-xs font-medium text-slate-500">Trial Balance</div>
                <div className="mt-1 flex items-center gap-1.5 text-xl font-bold text-emerald-600">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>Balanced</span>
                </div>
                <div className="mt-1 text-[11px] font-medium text-slate-500">
                  DR = CR · Diff {formatMoney(0, currency, fxRateUsdBdt)}
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="text-xs font-medium text-slate-500">Net Cash Flow YTD</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1d1d1f]">
                  {formatMoney(531_200_000 * kpiScale, currency, fxRateUsdBdt, true)}
                </div>
                <div className="mt-1 text-[11px] font-medium text-[#0071e3]">
                  FX: 1 USD = {fxRateUsdBdt} BDT
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <div className="text-xs font-medium text-slate-500">Reconciliation</div>
                <div className="mt-1 text-xl font-bold tracking-tight text-[#1d1d1f]">99.85%</div>
                <div className="mt-1 text-[11px] font-medium text-emerald-600">
                  Matched · {activeRole.label}
                </div>
              </GlassCard>
            </div>

            {/* Domain Group Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {DOMAIN_GROUPS.map((group) => {
                const active = domainFilter === group;
                return (
                  <button
                    key={group}
                    type="button"
                    onClick={() => setDomainFilter(group)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#1d1d1f] text-white shadow-sm'
                        : 'border border-slate-200/90 bg-white/80 text-slate-600 hover:bg-white hover:text-[#1d1d1f]'
                    }`}
                  >
                    {group}
                  </button>
                );
              })}
            </div>

            {/* 34 Core Module GlassCards Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visibleModules.map((mod: ErpModuleMeta) => (
                <GlassCard
                  key={mod.key}
                  interactive
                  onClick={() => openModule(mod.key)}
                  className="flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0071e3]/10 text-[#0071e3]">
                        <ModuleIcon name={mod.icon} className="h-5 w-5" />
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          mod.isPriority
                            ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {mod.kpiBadge}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Module {String(mod.number).padStart(2, '0')} · {mod.domain}
                      </div>
                      <h2 className="mt-0.5 text-sm font-bold text-[#1d1d1f]">{mod.name}</h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">
                        {mod.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-medium text-[#0071e3]">
                    <span>{mod.submodules.length} Sub-Modules</span>
                    <ChevronRight className="h-4 w-4" />
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        )}

        {/* LEVEL 2: SUB-MODULE CARDS GRID */}
        {selectedModule && !selectedSubmodule && (
          <div className="space-y-5">
            <GlassCard
              showTrafficLights
              windowTitle={`Module ${String(selectedModule.number).padStart(2, '0')} — ${selectedModule.name}`}
              headerRight={
                <button type="button" onClick={openDashboard} className="erp-btn-secondary py-1.5 text-xs">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All 34 Modules
                </button>
              }
            >
              <div className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wide text-[#0071e3]">
                      {selectedModule.domain} · {activeCompany.name}
                    </div>
                    <p className="mt-1 text-sm text-slate-600">{selectedModule.description}</p>
                  </div>
                  <span className="inline-flex w-fit items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    {selectedModule.kpiBadge}
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                  {selectedModule.submodules.map((sub, idx) => (
                    <GlassCard
                      key={sub}
                      interactive
                      onClick={() => openSubmodule(selectedModule.key, sub)}
                      className="flex items-center justify-between p-4"
                    >
                      <div className="min-w-0 pr-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Workspace {idx + 1}
                        </div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-[#1d1d1f]">
                          {sub}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          Open register, filters, Maker-Checker &amp; CSV export
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-[#0071e3]" />
                    </GlassCard>
                  ))}
                </div>
              </div>
            </GlassCard>
          </div>
        )}

        {/* LEVEL 3: PRIORITY STUDIOS & ALL 34-MODULE CRUD WORKSPACES */}
        {selectedModule && selectedSubmodule && (
          <div className="space-y-4">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => openModule(selectedModule.key)}
                className="erp-btn-secondary py-1.5 text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to {selectedModule.name} Sub-Modules
              </button>
            </div>

            {selectedModule.key === 'financial-management' ? (
              <Core10GlWorkspace />
            ) : selectedModule.key === 'human-capital-hrm' ? (
              <HrmPayrollStudio key={selectedSubmodule} initialSubmodule={selectedSubmodule} />
            ) : selectedModule.key === 'live-production-board' ? (
              <LiveProductionBoard initialSection={selectedSubmodule} />
            ) : selectedModule.key === 'taxation-mushak-nbr' ? (
              <NbrMushakStudio />
            ) : selectedModule.key === 'treasury-banking-loans' ? (
              <TreasuryBankingStudio />
            ) : selectedModule.key === 'commercial-merchandising' ? (
              <CommercialFobStudio />
            ) : selectedModule.key === 'security-gate-pass' ? (
              <SecurityGatePassStudio />
            ) : selectedModule.key === 'maintenance-utility-etp' ? (
              <MaintenanceEtpStudio />
            ) : selectedModule.key === 'supply-chain-procurement' ? (
              <ProcurementStudio />
            ) : selectedModule.key === 'inventory-warehouse' ? (
              <InventoryWmsStudio />
            ) : selectedModule.key === 'sales-crm' ? (
              <DualModeSalesStudio />
            ) : selectedModule.key === 'import-export-lc' ? (
              <ImportExportLcStudio />
            ) : selectedModule.key === 'it-system-admin' ? (
              <SystemAdminStudio />
            ) : selectedModule.key === 'heavy-industry-plants' ? (
              <HeavyIndustryPlantsStudio />
            ) : (
              <GenericModuleStudio
                key={`${selectedModule.key}:${selectedSubmodule}`}
                moduleMeta={selectedModule}
                submoduleName={selectedSubmodule}
              />
            )}
          </div>
        )}
      </main>

      <GlobalSearchModal />
      <PrintStudioModal open={printStudioOpen} onClose={() => setPrintStudioOpen(false)} />
      <LoginModal open={loginOpen} onClose={() => setLoginOpen(false)} />
      <ConfirmModalHost />
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <ErpProvider>
      <ErpShell />
    </ErpProvider>
  );
}

export default App;
