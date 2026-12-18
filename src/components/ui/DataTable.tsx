import type { ReactNode } from "react";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { cn } from "@/utils/cn";
import { Button, Input } from "./primitives";
import { usePreferences } from "@/app/preferences-context";

export interface Column<T> {
  key: string;
  header: string;
  className?: string;
  render: (row: T) => ReactNode;
}

export interface PaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading,
  emptyTitle,
  emptyHint,
  search,
  filters,
  actions,
  pagination,
  onRowClick,
}: {
  columns: Column<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyHint?: string;
  search?: {
    value: string;
    placeholder?: string;
    onChange: (value: string) => void;
  };
  filters?: ReactNode;
  actions?: (row: T) => ReactNode;
  pagination?: PaginationProps;
  onRowClick?: (row: T) => void;
}) {
  const { t, format, density } = usePreferences();
  const cellPad = density === "compact" ? "px-3 py-2" : "px-4 py-3";

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-xs dark:bg-[#0D232B]">
      {(search || filters) ? (
        <div className="flex flex-col gap-3 border-b border-border bg-surface/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:bg-[#091A21]/60">
          {search ? (
            <div className="relative w-full sm:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/40 dark:text-white/40" />
              <Input
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                placeholder={search.placeholder || t.common.search}
                className="pl-9 bg-white dark:bg-[#0A1F27]"
              />
            </div>
          ) : (
            <div />
          )}
          {filters ? <div className="flex flex-wrap items-center gap-2">{filters}</div> : null}
        </div>
      ) : null}

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-border bg-surface/80 text-[11px] font-bold uppercase tracking-wider text-navy/60 dark:bg-[#091A21]/80 dark:text-[#9FC3CC]">
              {columns.map((col) => (
                <th key={col.key} className={cn("px-4 py-3 whitespace-nowrap", col.className)}>
                  {col.header}
                </th>
              ))}
              {actions ? <th className="px-4 py-3 text-right whitespace-nowrap">{t.common.actions}</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  {columns.map((col) => (
                    <td key={col.key} className={cellPad}>
                      <div className="h-4 w-3/4 rounded bg-surface" />
                    </td>
                  ))}
                  {actions ? (
                    <td className={cn(cellPad, "text-right")}>
                      <div className="ml-auto h-4 w-16 rounded bg-surface" />
                    </td>
                  ) : null}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className="px-4 py-12 text-center">
                  <p className="font-display font-semibold text-navy dark:text-white">
                    {emptyTitle ?? t.common.noData}
                  </p>
                  <p className="mt-1 text-xs text-navy/55 dark:text-[#9FC3CC]">{emptyHint ?? t.common.noDataHint}</p>
                </td>
              </tr>
            ) : (
              data.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "transition-colors hover:bg-surface/65 dark:hover:bg-white/5",
                    onRowClick && "cursor-pointer",
                  )}
                >
                  {columns.map((col) => (
                    <td key={col.key} className={cn(cellPad, "align-middle text-navy dark:text-[#E6F4F7]", col.className)}>
                      {col.render(row)}
                    </td>
                  ))}
                  {actions ? (
                    <td
                      className={cn(cellPad, "align-middle text-right whitespace-nowrap")}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">{actions(row)}</div>
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {pagination && pagination.totalPages > 0 ? (
        <div className="flex flex-col gap-2 border-t border-border bg-surface/40 px-4 py-3 text-xs text-navy/65 sm:flex-row sm:items-center sm:justify-between dark:bg-[#091A21]/60 dark:text-[#9FC3CC]">
          <div>
            {format(t.common.pageOf, {
              page: pagination.page,
              totalPages: Math.max(1, pagination.totalPages),
              total: pagination.total,
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page <= 1}
              onClick={() => pagination.onPageChange(pagination.page - 1)}
              icon={<ChevronLeft className="h-3.5 w-3.5" />}
            >
              {t.common.prev}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => pagination.onPageChange(pagination.page + 1)}
            >
              {t.common.next}
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
