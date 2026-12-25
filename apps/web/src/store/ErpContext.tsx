import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { CurrencyCode } from '../utils/currency';
import {
  CompanyOption,
  ERP_MODULES,
  ErpModuleMeta,
  RBAC_ROLES,
  SISTER_CONCERNS,
} from './erpCatalog';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

export interface ConfirmDialogState {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  onConfirm: () => void;
}

interface ErpContextValue {
  activeCompany: CompanyOption;
  setActiveCompanyById: (id: string) => void;
  currency: CurrencyCode;
  setCurrency: (c: CurrencyCode) => void;
  fxRateUsdBdt: number;
  setFxRateUsdBdt: (rate: number) => void;
  activeRole: (typeof RBAC_ROLES)[number];
  setActiveRoleCode: (code: string) => void;
  // 3-Level Drill-Down Navigation
  selectedModule: ErpModuleMeta | null;
  selectedSubmodule: string | null;
  openDashboard: () => void;
  openModule: (moduleKey: string) => void;
  openSubmodule: (moduleKey: string, submoduleName: string) => void;
  // Global Search Modal
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  // Custom Toasts & Confirmation Modal (Zero native dialogs)
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastType) => void;
  dismissToast: (id: string) => void;
  confirmState: ConfirmDialogState | null;
  requestConfirm: (options: Omit<ConfirmDialogState, 'open'>) => void;
  closeConfirm: () => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

const STORAGE_KEY = 'enterprise_erp_preferences_v1';

export const ErpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeCompany, setActiveCompany] = useState<CompanyOption>(SISTER_CONCERNS[0]);
  const [currency, setCurrency] = useState<CurrencyCode>('USD');
  const [fxRateUsdBdt, setFxRateUsdBdt] = useState<number>(120.0);
  const [activeRole, setActiveRole] = useState<(typeof RBAC_ROLES)[number]>(RBAC_ROLES[0]);
  const [selectedModule, setSelectedModule] = useState<ErpModuleMeta | null>(null);
  const [selectedSubmodule, setSelectedSubmodule] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmDialogState | null>(null);

  // Restore saved preferences from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (parsed.companyId) {
        const comp = SISTER_CONCERNS.find((c) => c.id === parsed.companyId);
        if (comp) setActiveCompany(comp);
      }
      if (parsed.currency === 'USD' || parsed.currency === 'BDT') setCurrency(parsed.currency);
      if (typeof parsed.fxRateUsdBdt === 'number' && parsed.fxRateUsdBdt > 0) {
        setFxRateUsdBdt(parsed.fxRateUsdBdt);
      }
    } catch {
      // Ignore corrupt storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          companyId: activeCompany.id,
          currency,
          fxRateUsdBdt,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [activeCompany.id, currency, fxRateUsdBdt]);

  // Global Cmd/Ctrl+K shortcut for Global Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const requestConfirm = useCallback((options: Omit<ConfirmDialogState, 'open'>) => {
    setConfirmState({ ...options, open: true });
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmState(null);
  }, []);

  const setActiveCompanyById = useCallback(
    (id: string) => {
      const comp = SISTER_CONCERNS.find((c) => c.id === id);
      if (comp) {
        setActiveCompany(comp);
        showToast(`Switched entity context to ${comp.name}`, 'info');
      }
    },
    [showToast]
  );

  const setActiveRoleCode = useCallback(
    (code: string) => {
      const role = RBAC_ROLES.find((r) => r.code === code);
      if (role) {
        setActiveRole(role);
        showToast(`Active RBAC role switched to ${role.label} (${role.user})`, 'info');
      }
    },
    [showToast]
  );

  const openDashboard = useCallback(() => {
    setSelectedModule(null);
    setSelectedSubmodule(null);
  }, []);

  const openModule = useCallback((moduleKey: string) => {
    const mod = ERP_MODULES.find((m) => m.key === moduleKey) || null;
    setSelectedModule(mod);
    setSelectedSubmodule(null);
  }, []);

  const openSubmodule = useCallback((moduleKey: string, submoduleName: string) => {
    const mod = ERP_MODULES.find((m) => m.key === moduleKey) || null;
    setSelectedModule(mod);
    setSelectedSubmodule(submoduleName);
  }, []);

  return (
    <ErpContext.Provider
      value={{
        activeCompany,
        setActiveCompanyById,
        currency,
        setCurrency,
        fxRateUsdBdt,
        setFxRateUsdBdt,
        activeRole,
        setActiveRoleCode,
        selectedModule,
        selectedSubmodule,
        openDashboard,
        openModule,
        openSubmodule,
        searchOpen,
        setSearchOpen,
        toasts,
        showToast,
        dismissToast,
        confirmState,
        requestConfirm,
        closeConfirm,
      }}
    >
      {children}
    </ErpContext.Provider>
  );
};

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
