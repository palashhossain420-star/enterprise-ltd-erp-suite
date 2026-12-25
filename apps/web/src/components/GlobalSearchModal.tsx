import { ArrowRight, Search } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { ERP_MODULES } from '../store/erpCatalog';
import { useErp } from '../store/ErpContext';
import { Modal } from './Modal';

export const GlobalSearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, openModule, openSubmodule } = useErp();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matches: Array<{
      moduleKey: string;
      moduleNumber: number;
      moduleName: string;
      domain: string;
      submodule?: string;
    }> = [];

    for (const mod of ERP_MODULES) {
      if (
        !q ||
        mod.name.toLowerCase().includes(q) ||
        mod.domain.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q)
      ) {
        matches.push({
          moduleKey: mod.key,
          moduleNumber: mod.number,
          moduleName: mod.name,
          domain: mod.domain,
        });
      }
      for (const sub of mod.submodules) {
        if (q && sub.toLowerCase().includes(q)) {
          matches.push({
            moduleKey: mod.key,
            moduleNumber: mod.number,
            moduleName: mod.name,
            domain: mod.domain,
            submodule: sub,
          });
        }
      }
    }
    return matches.slice(0, 18);
  }, [query]);

  return (
    <Modal
      open={searchOpen}
      title="Global ERP Search"
      subtitle="Jump directly to any of the 34 core modules or 170+ sub-modules"
      onClose={() => setSearchOpen(false)}
      maxWidthClass="sm:max-w-xl"
    >
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type module, Mushak, Payroll, Sewing, BTB LC, CapEx..."
          className="erp-input pl-10"
        />
      </div>

      <div className="max-h-80 space-y-1.5 overflow-y-auto pr-1">
        {results.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-400">
            No matching modules or sub-modules found.
          </p>
        ) : (
          results.map((item, idx) => (
            <button
              key={`${item.moduleKey}-${item.submodule || 'root'}-${idx}`}
              type="button"
              onClick={() => {
                if (item.submodule) {
                  openSubmodule(item.moduleKey, item.submodule);
                } else {
                  openModule(item.moduleKey);
                }
                setSearchOpen(false);
                setQuery('');
              }}
              className="flex w-full items-center justify-between rounded-xl border border-transparent px-3.5 py-2.5 text-left transition hover:border-slate-200 hover:bg-slate-50"
            >
              <div>
                <div className="text-sm font-semibold text-[#1d1d1f]">
                  {item.submodule ? (
                    <>
                      <span>{item.submodule}</span>
                      <span className="ml-2 text-xs font-normal text-slate-500">
                        in #{item.moduleNumber} {item.moduleName}
                      </span>
                    </>
                  ) : (
                    <span>
                      #{item.moduleNumber} {item.moduleName}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500">{item.domain}</div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          ))
        )}
      </div>
    </Modal>
  );
};
