import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Clock } from "lucide-react";
import { toast } from "sonner";
import { CenterDialog } from "../ui/SidePanel";
import { Button } from "../ui/button";
import { cn } from "../../utils/cn";
import { daysAgo, isLate, useAdmin, type AdminRole } from "../../data/admin";

// Shared pieces for the admin pages. Same shell, toolbar and panels as Student and Company;
// these only add what every admin queue needs: a waiting tag, a decision dialog that always
// asks for a reason, a compact table and role checks.

/** "Waiting X days"; red once it is over 48 hours. */
export function Waiting({ at, prefix = "Waiting" }: { at: string; prefix?: string }) {
  const d = daysAgo(at);
  const late = isLate(at);
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap text-xs", late ? "font-semibold text-danger" : "text-muted-foreground")}>
      <Clock className="size-3.5" aria-hidden="true" />
      {prefix ? (d === 0 ? "Today" : `${prefix} ${d} day${d === 1 ? "" : "s"}`) : (d === 0 ? "Today" : `${d} day${d === 1 ? "" : "s"} ago`)}
      {late && <span className="sr-only"> (over 48 hours)</span>}
    </span>
  );
}

export const fmtDate = (iso: string) => new Date(iso.length <= 10 ? iso + "T00:00" : iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
export const fmtDateTime = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export interface DecisionOption { key: string; label: string; tone?: "primary" | "danger" | "secondary"; hint?: string }

/** Decision dialog: pick one option, a reason is always required (it goes to the audit log and to the sender). */
export function DecisionDialog({ open, onOpenChange, title, options, initial, presets, onConfirm, children, confirmLabel }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode;
  options: DecisionOption[]; initial?: string; presets?: string[];
  onConfirm: (key: string, reason: string) => void; children?: React.ReactNode; confirmLabel?: string;
}) {
  const [pick, setPick] = useState(initial ?? options[0]?.key);
  const [reason, setReason] = useState("");
  useEffect(() => { if (open) { setPick(initial ?? options[0]?.key); setReason(""); } }, [open, initial]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosen = options.find((o) => o.key === pick);
  const ok = reason.trim().length >= 5;
  return (
    <CenterDialog open={open} onOpenChange={onOpenChange} title={title} width="max-w-lg"
      footer={<>
        <Button variant="quiet" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button variant={chosen?.tone === "danger" ? "danger" : "primary"} disabled={!ok}
          onClick={() => { onConfirm(pick!, reason.trim()); onOpenChange(false); toast.success(`${chosen?.label}: done. The people involved were notified.`); }}>
          {confirmLabel ?? chosen?.label}
        </Button>
      </>}>
      <div className="space-y-4">
        {children}
        {options.length > 1 && (
          <fieldset>
            <legend className="mb-2 font-medium">Decision</legend>
            <div className="grid gap-2">
              {options.map((o) => (
                <label key={o.key} className={cn("flex cursor-pointer items-start gap-3 rounded-md border p-3", pick === o.key ? "border-signal bg-signal-tint" : "border-card-border hover:border-secondary-border-hover")}>
                  <input type="radio" name="decision" checked={pick === o.key} onChange={() => setPick(o.key)} className="mt-0.5 accent-[var(--signal)]" />
                  <span><span className={cn("block font-medium", o.tone === "danger" && "text-danger")}>{o.label}</span>{o.hint && <span className="block text-xs text-muted-foreground">{o.hint}</span>}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div>
          <label htmlFor="decision-reason" className="mb-1 block font-medium">Reason <span className="font-normal text-muted-foreground">(required, sent to the people involved)</span></label>
          {presets && presets.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {presets.map((p) => <button key={p} type="button" onClick={() => setReason(p)} className="rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-quiet-hover">{p}</button>)}
            </div>
          )}
          <textarea id="decision-reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} placeholder="Explain your decision"
            className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25" />
        </div>
      </div>
    </CenterDialog>
  );
}

export interface Column<T> { key: string; label: string; className?: string; render: (row: T) => React.ReactNode }

/** Compact table; rows open the details panel. Becomes stacked cards on phones. */
export function AdminTable<T extends { id: string }>({ rows, columns, onOpen, empty = "Nothing here.", label }: {
  rows: T[]; columns: Column<T>[]; onOpen?: (row: T) => void; empty?: string; label: string;
}) {
  if (rows.length === 0) return <p className="rounded-lg border border-card-border bg-card p-10 text-center text-sm text-muted-foreground shadow-soft">{empty}</p>;
  return (
    <div className="overflow-hidden rounded-lg border border-card-border bg-card shadow-soft">
      <table className="w-full text-sm" aria-label={label}>
        <thead className="hidden border-b border-divider md:table-header-group">
          <tr>{columns.map((c) => <th key={c.key} scope="col" className={cn("px-4 py-2.5 text-left text-xs font-medium text-muted-foreground", c.className)}>{c.label}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-divider">
          {rows.map((r) => (
            <tr key={r.id} tabIndex={onOpen ? 0 : undefined} onClick={() => onOpen?.(r)} onKeyDown={(e) => { if (onOpen && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onOpen(r); } }}
              className={cn("flex flex-col gap-1 p-4 md:table-row md:p-0", onOpen && "cursor-pointer hover:bg-quiet-hover focus-visible:bg-quiet-hover focus-visible:outline-none")}>
              {columns.map((c) => <td key={c.key} className={cn("md:px-4 md:py-3 md:align-middle", c.className)}>{c.render(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Small labelled block inside a details panel. */
export function PanelSection({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={className}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

export function Facts({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
      {items.map(([k, v]) => <React.Fragment key={k}><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-words">{v}</dd></React.Fragment>)}
    </dl>
  );
}

export function Timeline({ items }: { items: { at: string; text: string; down?: boolean }[] }) {
  return (
    <ol className="space-y-3 border-l-2 border-divider pl-4">
      {items.map((t, i) => (
        <li key={i} className="relative text-sm">
          <span aria-hidden="true" className={cn("absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full", t.down ? "bg-danger" : "bg-signal")} />
          <span className="font-semibold">{t.at}</span> · {t.text}
        </li>
      ))}
    </ol>
  );
}

const MODERATOR_PAGES = ["feedback", "credibility", "reports"];
/** Moderators see only feedback, credibility and reports actions; other actions are hidden, not disabled. */
export function useCan() {
  const { role } = useAdmin();
  return {
    role: role as AdminRole,
    can: (area: "feedback" | "credibility" | "reports" | "verification" | "users" | "requests" | "skills" | "rules" | "settings") =>
      role === "Super admin" || MODERATOR_PAGES.includes(area),
  };
}

export function ModeratorNote() {
  return <p className="rounded-md bg-muted px-4 py-3 text-sm text-muted-foreground">You are signed in as a Moderator. You can view this page; decisions here are for Super admins.</p>;
}

/** Read a URL param and keep it in sync (tab, selected id).
 *  Several setters called in the same click (e.g. change tab and clear the selection) are merged
 *  into one URL update; separate updates would overwrite each other. */
let pending: URLSearchParams | null = null;
export function useParam(name: string, fallback = ""): [string, (v: string) => void] {
  const [params, setParams] = useSearchParams();
  const value = params.get(name) ?? fallback;
  const setValue = (v: string) => {
    const next = pending ?? new URLSearchParams(window.location.search);
    if (v && v !== fallback) next.set(name, v); else next.delete(name);
    if (!pending) { pending = next; queueMicrotask(() => { const p = pending; pending = null; if (p) setParams(p, { replace: true }); }); }
  };
  return [value, setValue];
}

export function toggleIn<K>(list: K[], k: K) { return list.includes(k) ? list.filter((x) => x !== k) : [...list, k]; }
