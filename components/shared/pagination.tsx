"use client";
import * as React from "react";
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { t } from "@/lib/i18n";
import { cn } from "@/lib/utils";

function pageList(page: number, pages: number): (number | null)[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const out: (number | null)[] = [1];
  const from = Math.max(2, page - 1);
  const to = Math.min(pages - 1, page + 1);
  if (from > 2) out.push(null);
  for (let p = from; p <= to; p++) out.push(p);
  if (to < pages - 1) out.push(null);
  out.push(pages);
  return out;
}

export function PaginationBar({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50],
  summaryExtra,
  compact,
  className,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (next: number) => void;
  onPageSizeChange?: (next: number) => void;
  pageSizeOptions?: number[];
  summaryExtra?: React.ReactNode;
  /** one short row for a narrow list: "1–10 / 42" and previous / next; nothing while everything fits one page */
  compact?: boolean;
  className?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total === 0 && page === 1) return null;

  const start = total ? (page - 1) * pageSize + 1 : 0;
  const end = Math.min(total, page * pageSize);

  const navBtn =
    "inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition hover:bg-surface hover:text-foreground hover:shadow-xs disabled:pointer-events-none disabled:opacity-35";

  if (compact) {
    if (pages === 1 && page === 1) return null;
    return (
      <nav aria-label={t("Pagination")} className={cn("flex items-center justify-between gap-2 border-t border-border bg-elevated/25 px-4 py-1.5 text-xs text-muted-foreground", className)}>
        <span className="tabular min-w-0 truncate">
          <span className="font-semibold text-foreground">{start}–{end}</span> / {total.toLocaleString()}
        </span>
        <span className="flex shrink-0 items-center gap-1">
          <button type="button" className={cn(navBtn, "size-8")} disabled={page <= 1} onClick={() => onPageChange(page - 1)} aria-label={t("Previous page")}>
            <ChevronLeft className="size-4" />
          </button>
          <span className="tabular whitespace-nowrap" aria-current="page">
            {t("Page")} {page} / {pages}
          </span>
          <button type="button" className={cn(navBtn, "size-8")} disabled={page >= pages} onClick={() => onPageChange(page + 1)} aria-label={t("Next page")}>
            <ChevronRight className="size-4" />
          </button>
        </span>
      </nav>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-3 border-t border-border bg-elevated/25 px-4 py-2.5 text-xs text-muted-foreground",
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="tabular">
          {t("Showing")}{" "}
          <span className="font-semibold text-foreground">
            {start}–{end}
          </span>{" "}
          {t("of")} <span className="font-semibold text-foreground">{total.toLocaleString()}</span>
          {summaryExtra}
        </span>

        {onPageSizeChange && total > Math.min(...pageSizeOptions) && (
          <>
            <span className="hidden h-3.5 w-px bg-border sm:inline-block" />
            <div className="flex items-center gap-2">
              <span className="text-faint">{t("Rows")}</span>
              <Select value={String(pageSize)} onValueChange={(v) => onPageSizeChange(Number(v))}>
                <SelectTrigger className="h-7 w-[68px] rounded-md border-border bg-surface px-2 text-xs font-medium text-foreground shadow-2xs" aria-label={t("Rows per page")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pageSizeOptions.map((n) => (
                    <SelectItem key={n} value={String(n)}>
                      {n}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </>
        )}
      </div>

      {/* one page: nothing to turn to */}
      {(pages > 1 || page > 1) && (
      <div className="flex items-center gap-2">
        <span className="hidden tabular text-faint sm:inline">
          {t("Page")} {page} / {pages}
        </span>
        <nav
          aria-label={t("Pagination")}
          className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-elevated/60 p-0.5"
        >
          {pages > 5 && (
            <button
              type="button"
              className={navBtn}
              disabled={page <= 1}
              onClick={() => onPageChange(1)}
              aria-label={t("First page")}
            >
              <ChevronsLeft className="size-3.5" />
            </button>
          )}
          <button
            type="button"
            className={navBtn}
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            aria-label={t("Previous page")}
          >
            <ChevronLeft className="size-3.5" />
          </button>

          {pageList(page, pages).map((p, i) =>
            p === null ? (
              <span key={`gap${i}`} className="inline-flex h-7 min-w-6 items-center justify-center px-1 text-faint">
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-current={page === p ? "page" : undefined}
                className={cn(
                  "tabular inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs font-medium transition",
                  page === p
                    ? "bg-primary text-primary-foreground shadow-xs"
                    : "text-muted-foreground hover:bg-surface hover:text-foreground",
                )}
              >
                {p}
              </button>
            ),
          )}

          <button
            type="button"
            className={navBtn}
            disabled={page >= pages}
            onClick={() => onPageChange(page + 1)}
            aria-label={t("Next page")}
          >
            <ChevronRight className="size-3.5" />
          </button>
          {pages > 5 && (
            <button
              type="button"
              className={navBtn}
              disabled={page >= pages}
              onClick={() => onPageChange(pages)}
              aria-label={t("Last page")}
            >
              <ChevronsRight className="size-3.5" />
            </button>
          )}
        </nav>
      </div>
      )}
    </div>
  );
}
