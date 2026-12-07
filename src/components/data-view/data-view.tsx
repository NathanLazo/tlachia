"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "~/lib/cn";
import { Alert } from "../ui/alert";
import { Button } from "../ui/button";
import { NativeSelect } from "../ui/input";
import { Skeleton } from "../ui/skeleton";

export type ColumnRole = "title" | "subtitle" | "badge" | "field" | "hidden";

export type Column<T> = {
  key: string;
  header: string;
  role: ColumnRole;
  cell: (row: T) => React.ReactNode;
  className?: string;
  align?: "left" | "right";
};

export const PAGE_SIZES = [10, 25, 50, 100] as const;

// ───────────── Toolbar ─────────────

export type FilterDef = { key: string; label: string; value: string | undefined; options: { value: string; label: string }[]; onChange: (v: string | undefined) => void };

export function DataToolbar({ search, onSearch, placeholder, filters = [], actions }: { search: string; onSearch: (q: string) => void; placeholder: string; filters?: FilterDef[]; actions?: React.ReactNode }) {
  const [draft, setDraft] = useState(search);
  useEffect(() => {
    const id = setTimeout(() => {
      if (draft !== search) onSearch(draft);
    }, 250);
    return () => clearTimeout(id);
  }, [draft, search, onSearch]);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5 rounded-lg px-2 py-1 hairline focus-within:shadow-[inset_0_0_0_1px_var(--primary)] sm:max-w-xl">
        <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        {filters.filter((f) => f.value).map((f) => (
          <span key={f.key} className="inline-flex h-6 items-center gap-1 rounded-md bg-accent pr-1 pl-2 text-[11px]">
            <span className="text-muted-foreground">{f.label}:</span>
            {f.options.find((o) => o.value === f.value)?.label}
            <button type="button" onClick={() => f.onChange(undefined)} className="rounded p-0.5 hover:bg-background" aria-label={`× ${f.label}`}>
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-7 min-w-32 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground/70"
        />
        {filters.map((f) => (
          <NativeSelect
            key={f.key}
            aria-label={f.label}
            value={f.value ?? ""}
            onChange={(e) => f.onChange(e.target.value || undefined)}
            className="h-6 w-auto border-0 text-[11px] text-muted-foreground shadow-none"
          >
            <option value="">{f.label}</option>
            {f.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </NativeSelect>
        ))}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

// ───────────── Table / cards ─────────────

type TableProps<T> = {
  columns: Column<T>[];
  rows: T[] | undefined;
  rowKey: (row: T) => string;
  status: "pending" | "error" | "success";
  refetching?: boolean;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
  empty: React.ReactNode;
  errorTitle: string;
};

export function DataTable<T>({ columns, rows, rowKey, status, refetching, onRetry, onRowClick, empty, errorTitle }: TableProps<T>) {
  const t = useTranslations("Common.actions");
  const visible = columns.filter((c) => c.role !== "hidden");

  if (status === "error")
    return (
      <div className="p-4">
        <Alert title={errorTitle} action={onRetry && <Button size="sm" onClick={onRetry}>{t("retry")}</Button>} />
      </div>
    );

  if (status === "pending" && !rows)
    return (
      <div className="grid gap-px border-y" aria-busy>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 px-4 py-3">
            {visible.map((c) => (
              <Skeleton key={c.key} className={cn("h-3.5", c.role === "title" ? "w-28" : "w-20")} />
            ))}
          </div>
        ))}
      </div>
    );

  if (!rows || rows.length === 0) return <div className="px-4 py-10">{empty}</div>;

  return (
    <div className={cn("transition-opacity", refetching && "pointer-events-none opacity-60")} aria-busy={refetching || undefined}>
      {/* Desktop */}
      <table className="hidden w-full border-y text-[13px] md:table">
        <thead>
          <tr className="text-left text-[11px] text-muted-foreground">
            {visible.map((c) => (
              <th key={c.key} scope="col" className={cn("h-8 px-4 font-medium", c.align === "right" && "text-right", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
              className={cn("border-t transition-colors", onRowClick && "cursor-pointer hover:bg-accent/50")}
            >
              {visible.map((c) => (
                <td key={c.key} className={cn("h-11 px-4", c.align === "right" && "text-right tabular", c.className)}>
                  {c.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {/* Mobile */}
      <ul className="grid gap-px border-y bg-border md:hidden">
        {rows.map((row) => {
          const title = visible.find((c) => c.role === "title");
          const subtitle = visible.find((c) => c.role === "subtitle");
          const badges = visible.filter((c) => c.role === "badge");
          const fields = visible.filter((c) => c.role === "field");
          return (
            <li key={rowKey(row)} className="bg-canvas">
              <button type="button" disabled={!onRowClick} onClick={onRowClick ? () => onRowClick(row) : undefined} className="grid w-full gap-2 p-4 text-left">
                <div className="flex items-start justify-between gap-2">
                  <div className="grid gap-0.5">
                    <span className="text-[13px] font-medium">{title?.cell(row)}</span>
                    {subtitle && <span className="text-xs text-muted-foreground">{subtitle.cell(row)}</span>}
                  </div>
                  <div className="flex flex-wrap justify-end gap-1">{badges.map((b) => <span key={b.key}>{b.cell(row)}</span>)}</div>
                </div>
                {fields.length > 0 && (
                  <dl className="grid grid-cols-2 gap-1 text-xs">
                    {fields.map((fd) => (
                      <div key={fd.key}>
                        <dt className="text-muted-foreground">{fd.header}</dt>
                        <dd className="tabular">{fd.cell(row)}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ───────────── Pagination ─────────────

export function DataPagination({ page, pageSize, total, onPage, onPageSize }: { page: number; pageSize: number; total: number; onPage: (p: number) => void; onPageSize: (s: number) => void }) {
  const t = useTranslations("Common.pagination");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 text-xs text-muted-foreground">
      <span className="tabular">{t("range", { from, to, total })}</span>
      <div className="flex items-center gap-2">
        <NativeSelect aria-label={t("pageSize")} value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} className="h-7 w-auto text-xs">
          {PAGE_SIZES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </NativeSelect>
        <Button size="icon" variant="ghost" className="size-7" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label={t("previous")}>
          <ChevronLeft />
        </Button>
        <span className="tabular">{t("page", { page, pages })}</span>
        <Button size="icon" variant="ghost" className="size-7" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label={t("next")}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon?: React.ReactNode; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-sm justify-items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center">
      {icon && <div className="mb-1 text-muted-foreground [&_svg]:size-6">{icon}</div>}
      <p className="text-sm font-medium">{title}</p>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
