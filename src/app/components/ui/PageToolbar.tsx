import React, { useState } from "react";
import { ArrowUpDown, Check, Search, SlidersHorizontal, X } from "lucide-react";
import * as DropdownPrimitive from "@radix-ui/react-dropdown-menu";
import { cn } from "../../utils/cn";

// The fixed toolbar system (owner's pick, "C + B text, option 2"), used on every portal page.
//  - PageTabs: big centred segmented tabs above the box; the selected tab is ink.
//  - ToolbarBox: small search (widens on focus or text) on the left, "Sort" and "Filters"
//    as quiet text buttons on the right, centred quick-filter chips with counts below.
// The signal colour marks what is active: the selected chip, the search focus, the filter count.

export interface PageTab<T extends string> { id: T; label: string; count?: number }

export function PageTabs<T extends string>({ tabs, value, onChange, label, className }: {
  tabs: PageTab<T>[]; value: T; onChange: (id: T) => void; label: string; className?: string;
}) {
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = tabs[(i + d + tabs.length) % tabs.length];
    onChange(n.id);
    (e.currentTarget.parentElement?.querySelector(`[data-tab="${n.id}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div className={cn("flex justify-center", className)}>
      <div role="tablist" aria-label={label} className="flex max-w-full overflow-x-auto rounded-lg border border-panel-border bg-panel p-1.5 shadow-soft">
        {tabs.map((t, i) => {
          const on = t.id === value;
          return (
            <button
              key={t.id} data-tab={t.id} type="button" role="tab" aria-selected={on} tabIndex={on ? 0 : -1}
              onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-md px-5 text-[15px] transition-colors sm:px-8",
                on ? "bg-primary font-semibold text-primary-foreground" : "text-muted-foreground hover:bg-quiet-hover hover:text-foreground"
              )}
            >
              {t.label}
              {t.count !== undefined && <span className="text-xs tabular-nums opacity-70">{t.count}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export interface Chip<K extends string> { key: K; label: string; count?: number }
export interface SortOption<S extends string> { key: S; label: string }

export function ToolbarBox<K extends string, S extends string>({
  search, onSearch, searchLabel, placeholder = "Search",
  sort, sorts, onSort,
  chips, active = [], onToggle, filterCount = 0, filtersOpen, onFiltersOpen,
  panel, children, className, inlineChips = false,
}: {
  search?: string; onSearch?: (v: string) => void; searchLabel?: string; placeholder?: string;
  sort?: S; sorts?: SortOption<S>[]; onSort?: (s: S) => void;
  chips?: Chip<K>[]; active?: K[]; onToggle?: (k: K) => void;
  /** Number of extra filters set inside the Filters panel. */
  filterCount?: number; filtersOpen?: boolean; onFiltersOpen?: (open: boolean) => void;
  /** Content of the Filters panel (drop-downs); the Filters button shows only when given. */
  panel?: React.ReactNode;
  /** Extra controls on the right, before Sort. */
  children?: React.ReactNode;
  className?: string;
  /** One row only: chips sit in the middle of the top row (pages with few chips). */
  inlineChips?: boolean;
}) {
  const [focus, setFocus] = useState(false);
  const wide = focus || !!search;
  const sortLabel = sorts?.find((s) => s.key === sort)?.label;
  return (
    <div className={cn("space-y-4 rounded-lg border border-panel-border bg-panel p-4 shadow-soft", className)}>
      <div className={cn("flex flex-wrap items-center justify-between gap-2", inlineChips && "sm:grid sm:grid-cols-[1fr_auto_1fr]")}>
        {onSearch ? (
          <label className={cn(
            "flex h-10 w-full items-center gap-2 rounded-full border bg-card px-3 text-sm transition-[width,border-color,box-shadow] duration-200 sm:w-44",
            wide ? "border-signal ring-2 ring-signal/25 sm:w-80" : "border-input hover:border-secondary-border-hover"
          )}>
            <Search className={cn("size-4 shrink-0", wide ? "text-signal" : "text-muted-foreground")} aria-hidden="true" />
            <input
              type="search" value={search} onChange={(e) => onSearch(e.target.value)}
              onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
              placeholder={wide ? placeholder : "Search"} aria-label={searchLabel ?? placeholder}
              className="min-w-0 flex-1 border-0 bg-transparent p-0 outline-none focus:outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {search && (
              <button type="button" onClick={() => onSearch("")} aria-label="Clear search" className="grid size-6 place-items-center rounded-full text-muted-foreground hover:bg-quiet-hover hover:text-foreground">
                <X className="size-3.5" />
              </button>
            )}
          </label>
        ) : <span />}
        {inlineChips && chips && onToggle && (
          <div className="flex flex-1 flex-wrap justify-center gap-2 sm:justify-self-center">
            {chips.map((c) => {
              const on = active.includes(c.key);
              return (
                <button key={c.key} type="button" aria-pressed={on} onClick={() => onToggle(c.key)}
                  className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted text-foreground hover:bg-quiet-hover")}>
                  {c.label}{c.count !== undefined && <span className={cn("text-xs tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>{c.count}</span>}
                  {on && <X className="size-3.5" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-1 sm:justify-self-end">
          {children}
          {sorts && onSort && (
            <DropdownPrimitive.Root>
              <DropdownPrimitive.Trigger className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover data-[state=open]:bg-quiet-hover" aria-label={`Sort: ${sortLabel}`}>
                <ArrowUpDown className="size-4" aria-hidden="true" />{sortLabel}
              </DropdownPrimitive.Trigger>
              <DropdownPrimitive.Portal>
                <DropdownPrimitive.Content align="end" sideOffset={4} className="z-50 min-w-44 rounded-md border border-card-border bg-card p-1 text-sm shadow-soft">
                  <DropdownPrimitive.RadioGroup value={sort} onValueChange={(v) => onSort(v as S)}>
                    {sorts.map((s) => (
                      <DropdownPrimitive.RadioItem key={s.key} value={s.key} className="flex h-9 cursor-pointer items-center gap-2 rounded-sm px-2 outline-none data-[highlighted]:bg-quiet-hover">
                        <span className="grid size-4 place-items-center"><DropdownPrimitive.ItemIndicator><Check className="size-4 text-signal" /></DropdownPrimitive.ItemIndicator></span>
                        {s.label}
                      </DropdownPrimitive.RadioItem>
                    ))}
                  </DropdownPrimitive.RadioGroup>
                </DropdownPrimitive.Content>
              </DropdownPrimitive.Portal>
            </DropdownPrimitive.Root>
          )}
          {panel && onFiltersOpen && (
            <button
              type="button" aria-expanded={!!filtersOpen} onClick={() => onFiltersOpen(!filtersOpen)}
              className={cn("inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover", filtersOpen && "bg-quiet-hover")}
            >
              <SlidersHorizontal className="size-4" aria-hidden="true" />Filters
              {filterCount > 0 && <span className="rounded-sm bg-signal px-1.5 text-xs tabular-nums text-on-signal">{filterCount}</span>}
            </button>
          )}
        </div>
      </div>

      {!inlineChips && chips && chips.length > 0 && onToggle && (
        <div className="flex flex-wrap justify-center gap-2 border-t border-divider pt-4">
          {chips.map((c) => {
            const on = active.includes(c.key);
            return (
              <button
                key={c.key} type="button" aria-pressed={on} onClick={() => onToggle(c.key)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm transition-colors",
                  on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted text-foreground hover:bg-quiet-hover"
                )}
              >
                {c.label}
                {c.count !== undefined && <span className={cn("text-xs tabular-nums", on ? "opacity-80" : "text-muted-foreground")}>{c.count}</span>}
                {on && <X className="size-3.5" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      )}

      {panel && filtersOpen && (
        <div className="flex flex-wrap justify-center gap-3 rounded-md bg-quiet-hover p-3">{panel}</div>
      )}
    </div>
  );
}

/** A drop-down used inside the Filters panel. */
export function FilterSelect({ label, value, options, onChange }: {
  label: string; value: string; options: [string, string][]; onChange: (v: string) => void;
}) {
  return (
    <label className={cn("inline-flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm", value !== "any" ? "border-signal" : "border-input")}>
      <span className="text-muted-foreground">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="border-0 bg-card p-0 text-sm font-medium text-foreground outline-none">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

/** Centred results line under the toolbar. */
export function ResultsLine({ shown, total, noun, extra }: { shown: number; total: number; noun: string; extra?: string }) {
  return (
    <p className="text-center text-sm text-muted-foreground" aria-live="polite">
      Showing <span className="tabular-nums">{shown}</span> of <span className="tabular-nums">{total}</span> {noun}{extra ? ` · ${extra}` : ""}
    </p>
  );
}
