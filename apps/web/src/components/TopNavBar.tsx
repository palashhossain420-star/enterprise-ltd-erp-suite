import { Building2, DollarSign, LogIn, Printer, Search, Shield, SlidersHorizontal } from 'lucide-react';
import React from 'react';
import { RBAC_ROLES, SISTER_CONCERNS } from '../store/erpCatalog';
import { useErp } from '../store/ErpContext';

export const TopNavBar: React.FC<{
  onOpenPrintStudio?: () => void;
  onOpenLogin?: () => void;
}> = ({ onOpenPrintStudio, onOpenLogin }) => {
  const {
    activeCompany,
    setActiveCompanyById,
    currency,
    setCurrency,
    fxRateUsdBdt,
    setFxRateUsdBdt,
    activeRole,
    setActiveRoleCode,
    openDashboard,
    setSearchOpen,
    showToast,
  } = useErp();

  return (
    <header className="no-print glass-bar sticky top-0 z-40">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Brand + macOS Traffic Lights */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-1.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#ff5f56] ring-1 ring-black/10" />
            <span className="h-3 w-3 rounded-full bg-[#ffbd2e] ring-1 ring-black/10" />
            <span className="h-3 w-3 rounded-full bg-[#27c93f] ring-1 ring-black/10" />
          </div>
          <button
            type="button"
            onClick={openDashboard}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0071e3] to-indigo-600 text-sm font-bold text-white shadow-sm">
              EL
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-[#1d1d1f]">
                ENTERPRISE LTD.
              </div>
              <div className="text-[11px] font-medium text-slate-500">
                Group of Industry ERP Suite · 34 Modules
              </div>
            </div>
          </button>
        </div>

        {/* Center: Global Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex flex-1 items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-100/70 px-3.5 py-2 text-sm text-slate-500 transition hover:bg-white sm:max-w-xs lg:max-w-sm"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-4 w-4 text-slate-400" />
            <span className="truncate">Search 34 modules &amp; sub-modules...</span>
          </span>
          <kbd className="hidden rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-500 sm:inline">
            ⌘K
          </kbd>
        </button>

        {/* Right Controls: Sister Concern Switcher, Currency/FX, RBAC Role */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Sister Concern Switcher */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5">
            <Building2 className="h-4 w-4 text-[#0071e3]" />
            <select
              value={activeCompany.id}
              onChange={(e) => setActiveCompanyById(e.target.value)}
              aria-label="Sister concern switcher"
              className="max-w-[175px] bg-transparent text-xs font-semibold text-[#1d1d1f] focus:outline-none"
            >
              {SISTER_CONCERNS.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* USD / BDT Currency Switcher + FX */}
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 p-1">
            <DollarSign className="ml-1 h-3.5 w-3.5 text-slate-400" />
            {(['USD', 'BDT'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  setCurrency(code);
                  showToast(`Display currency switched to ${code} (1 USD = ${fxRateUsdBdt} BDT)`, 'info');
                }}
                className={`rounded-lg px-2 py-1 text-xs font-semibold transition ${
                  currency === code
                    ? 'bg-[#0071e3] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {code}
              </button>
            ))}
            <div className="hidden items-center gap-1 border-l border-slate-200 pl-2 pr-1 text-[11px] text-slate-500 xl:flex">
              <SlidersHorizontal className="h-3 w-3" />
              <input
                type="number"
                min={50}
                max={500}
                step={0.5}
                value={fxRateUsdBdt}
                onChange={(e) => {
                  const val = Number(e.target.value) || 0;
                  if (val > 0) setFxRateUsdBdt(val);
                }}
                aria-label="USD to BDT exchange rate"
                className="w-14 bg-transparent font-semibold text-[#1d1d1f] focus:outline-none"
              />
            </div>
          </div>

          {/* RBAC Role Switcher */}
          <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/90 px-2.5 py-1.5">
            <Shield className="h-3.5 w-3.5 text-emerald-600" />
            <select
              value={activeRole.code}
              onChange={(e) => setActiveRoleCode(e.target.value)}
              aria-label="Active RBAC role"
              className="max-w-[130px] bg-transparent text-xs font-semibold text-[#1d1d1f] focus:outline-none"
            >
              {RBAC_ROLES.map((r) => (
                <option key={r.code} value={r.code}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {onOpenPrintStudio && (
            <button
              type="button"
              onClick={onOpenPrintStudio}
              className="erp-btn-secondary py-1.5 text-xs"
            >
              <Printer className="h-3.5 w-3.5 text-[#0071e3]" />
              Print Studio
            </button>
          )}

          {onOpenLogin && (
            <button
              type="button"
              onClick={onOpenLogin}
              className="erp-btn-primary py-1.5 text-xs"
            >
              <LogIn className="h-3.5 w-3.5" />
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
