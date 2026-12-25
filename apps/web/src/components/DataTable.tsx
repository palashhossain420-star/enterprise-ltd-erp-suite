import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckSquare,
  Download,
  Paperclip,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { useErp } from '../store/ErpContext';
import { CsvColumn, exportRowsToCsv } from '../utils/csvExport';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  csvValue: (row: T) => string | number | boolean | null | undefined;
  footerTotal?: (filteredRows: T[]) => React.ReactNode;
}

interface DataTableProps<T extends { id: string; attachmentCount?: number }> {
  title?: string;
  rows: T[];
  columns: DataTableColumn<T>[];
  exportFilename: string;
  categoryAccessor?: (row: T) => string;
  typeAccessor?: (row: T) => string;
  statusAccessor?: (row: T) => string;
  dateAccessor?: (row: T) => string;
  searchAccessor?: (row: T) => string;
  onBulkAction?: (action: 'APPROVE' | 'PENDING' | 'DELETE', selectedIds: string[]) => void;
  onAttachmentClick?: (row: T) => void;
  toolbarRight?: React.ReactNode;
}

const PAGE_SIZES = [5, 10, 25, 50, 100];

export function DataTable<T extends { id: string; attachmentCount?: number }>({
  rows,
  columns,
  exportFilename,
  categoryAccessor,
  typeAccessor,
  statusAccessor,
  dateAccessor,
  searchAccessor,
  onBulkAction,
  onAttachmentClick,
  toolbarRight,
}: DataTableProps<T>) {
  const { showToast, requestConfirm } = useErp();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const categories = useMemo(
    () =>
      categoryAccessor
        ? Array.from(new Set(rows.map(categoryAccessor).filter(Boolean))).sort()
        : [],
    [rows, categoryAccessor]
  );

  const types = useMemo(
    () => (typeAccessor ? Array.from(new Set(rows.map(typeAccessor).filter(Boolean))).sort() : []),
    [rows, typeAccessor]
  );

  const statuses = useMemo(
    () =>
      statusAccessor ? Array.from(new Set(rows.map(statusAccessor).filter(Boolean))).sort() : [],
    [rows, statusAccessor]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && searchAccessor && !searchAccessor(row).toLowerCase().includes(q)) return false;
      if (categoryFilter !== 'ALL' && categoryAccessor && categoryAccessor(row) !== categoryFilter) {
        return false;
      }
      if (typeFilter !== 'ALL' && typeAccessor && typeAccessor(row) !== typeFilter) return false;
      if (statusFilter !== 'ALL' && statusAccessor && statusAccessor(row) !== statusFilter) {
        return false;
      }
      if (dateAccessor) {
        const d = dateAccessor(row);
        if (dateFrom && d < dateFrom) return false;
        if (dateTo && d > dateTo) return false;
      }
      return true;
    });
  }, [
    rows,
    search,
    searchAccessor,
    categoryFilter,
    categoryAccessor,
    typeFilter,
    typeAccessor,
    statusFilter,
    statusAccessor,
    dateFrom,
    dateTo,
    dateAccessor,
  ]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return filtered;
    return [...filtered].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : String(col.csvValue(a) ?? '');
      const bv = col.sortValue ? col.sortValue(b) : String(col.csvValue(b) ?? '');
      const cmp =
        typeof av === 'number' && typeof bv === 'number'
          ? av - bv
          : String(av).localeCompare(String(bv));
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir, columns]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const toggleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const toggleAllVisible = () => {
    const visibleIds = pageRows.map((r) => r.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleOne = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleExportCsv = () => {
    const csvCols: CsvColumn<T>[] = columns.map((c) => ({
      header: c.header,
      accessor: c.csvValue,
    }));
    const count = exportRowsToCsv(exportFilename, sorted, csvCols);
    showToast(`Exported ${count} rows to ${exportFilename}.csv`, 'success');
  };

  const runBulk = (action: 'APPROVE' | 'PENDING' | 'DELETE') => {
    if (!onBulkAction || selectedIds.length === 0) return;
    if (action === 'DELETE') {
      requestConfirm({
        title: 'Confirm Bulk Delete',
        message: `Are you sure you want to permanently remove ${selectedIds.length} selected record(s)? Posted financial records remain protected.`,
        confirmLabel: 'Delete Selected',
        danger: true,
        onConfirm: () => {
          onBulkAction('DELETE', selectedIds);
          setSelectedIds([]);
        },
      });
      return;
    }
    onBulkAction(action, selectedIds);
    setSelectedIds([]);
  };

  const hasFooterTotals = columns.some((c) => Boolean(c.footerTotal));

  return (
    <div className="space-y-3">
      {/* Filters & Action Bar */}
      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-center">
          {searchAccessor && (
            <div className="relative min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter table..."
                className="erp-input pl-9"
              />
            </div>
          )}

          {categories.length > 0 && (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="erp-input sm:w-auto"
              aria-label="Filter by category"
            >
              <option value="ALL">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}

          {types.length > 0 && (
            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value);
                setPage(1);
              }}
              className="erp-input sm:w-auto"
              aria-label="Filter by type"
            >
              <option value="ALL">All Types</option>
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          )}

          {statuses.length > 0 && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="erp-input sm:w-auto"
              aria-label="Filter by status"
            >
              <option value="ALL">All Statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}

          {dateAccessor && (
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="erp-input w-auto"
                aria-label="From date"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="erp-input w-auto"
                aria-label="To date"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleExportCsv} className="erp-btn-secondary">
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          {toolbarRight}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {onBulkAction && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0071e3]/20 bg-[#0071e3]/5 px-4 py-2.5 text-sm">
          <span className="font-medium text-[#0071e3]">
            {selectedIds.length} record(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => runBulk('APPROVE')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
            >
              <CheckSquare className="h-3.5 w-3.5" />
              Approve
            </button>
            <button
              type="button"
              onClick={() => runBulk('PENDING')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-600"
            >
              Mark Pending
            </button>
            <button
              type="button"
              onClick={() => runBulk('DELETE')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      )}

      {/* Touch-Scrolling Responsive Table */}
      <div className="erp-table-wrap rounded-2xl border border-slate-200/80 bg-white/90">
        <table className="w-full min-w-[720px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 bg-slate-50/80 text-xs font-semibold uppercase tracking-wide text-slate-500">
              {onBulkAction && (
                <th className="w-10 px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={
                      pageRows.length > 0 && pageRows.every((r) => selectedIds.includes(r.id))
                    }
                    onChange={toggleAllVisible}
                    aria-label="Select all visible rows"
                    className="h-4 w-4 rounded border-slate-300 text-[#0071e3]"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-3.5 py-3 ${
                    col.align === 'right'
                      ? 'text-right'
                      : col.align === 'center'
                        ? 'text-center'
                        : 'text-left'
                  }`}
                >
                  {col.sortable ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(col.key)}
                      className="inline-flex items-center gap-1 hover:text-[#1d1d1f]"
                    >
                      {col.header}
                      {sortKey === col.key ? (
                        sortDir === 'asc' ? (
                          <ArrowUp className="h-3.5 w-3.5 text-[#0071e3]" />
                        ) : (
                          <ArrowDown className="h-3.5 w-3.5 text-[#0071e3]" />
                        )
                      ) : (
                        <ArrowUpDown className="h-3 w-3 opacity-40" />
                      )}
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
              {onAttachmentClick && <th className="w-16 px-3 py-3 text-center">Files</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (onBulkAction ? 1 : 0) + (onAttachmentClick ? 1 : 0)}
                  className="px-4 py-10 text-center text-sm text-slate-400"
                >
                  No records match the current filters.
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr key={row.id} className="transition hover:bg-slate-50/70">
                  {onBulkAction && (
                    <td className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(row.id)}
                        onChange={() => toggleOne(row.id)}
                        aria-label={`Select row ${row.id}`}
                        className="h-4 w-4 rounded border-slate-300 text-[#0071e3]"
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-3.5 py-3 text-[#1d1d1f] ${
                        col.align === 'right'
                          ? 'text-right tabular-nums'
                          : col.align === 'center'
                            ? 'text-center'
                            : 'text-left'
                      }`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                  {onAttachmentClick && (
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => onAttachmentClick(row)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600 hover:border-[#0071e3] hover:text-[#0071e3]"
                        title="Manage attachments"
                      >
                        <Paperclip className="h-3.5 w-3.5" />
                        <span>{row.attachmentCount ?? 0}</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
          {hasFooterTotals && sorted.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-slate-200 bg-slate-50/90 font-semibold text-[#1d1d1f]">
                {onBulkAction && <td className="px-3 py-3" />}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-3.5 py-3 ${
                      col.align === 'right'
                        ? 'text-right tabular-nums'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left'
                    }`}
                  >
                    {col.footerTotal ? col.footerTotal(sorted) : null}
                  </td>
                ))}
                {onAttachmentClick && <td className="px-3 py-3" />}
              </tr>
            </tfoot>
          )}
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="flex flex-col items-center justify-between gap-2 text-xs text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <span>Rows per page:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value) || 0);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-[#1d1d1f]"
          >
            {PAGE_SIZES.map((sz) => (
              <option key={sz} value={sz}>
                {sz}
              </option>
            ))}
          </select>
          <span>
            Showing {sorted.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
            {Math.min(safePage * pageSize, sorted.length)} of {sorted.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-[#1d1d1f] disabled:opacity-40"
          >
            Previous
          </button>
          <span className="px-2 font-medium text-[#1d1d1f]">
            Page {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-[#1d1d1f] disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
