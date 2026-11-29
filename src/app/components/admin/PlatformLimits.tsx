import React, { useState } from "react";
import { Lock } from "lucide-react";
import { Button } from "../ui/button";
import { DecisionDialog, useCan } from "./AdminKit";
import { DEFAULT_LIMITS, PLANS, getLimit, setLimit, useLimits, type LimitDef, type LimitGroup } from "../../data/config";
import { logAdminAction } from "../../data/admin";

// Platform limits on the Rules page (plan V2 admin 8). Three groups; plan limits have one column
// per plan (only Free now). Super admin only; a reason is required; values stay inside their
// bounds; changes never apply to past events. Student and company messages read these live.

const GROUPS: { id: LimitGroup; title: string; text: string }[] = [
  { id: "plan", title: "Per plan", text: "Can differ between plans. Only the Free plan exists now; paid plans add a column here." },
  { id: "integrity", title: "Integrity", text: "The same for everyone, on every plan. These protect how honest profiles are." },
  { id: "operations", title: "Operations", text: "Deadlines, windows and security. The same for everyone." },
];
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(2));

function Row({ d, edit }: { d: LimitDef; edit: boolean }) {
  useLimits();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState<{ plan: string; value: number } | null>(null);
  const plans = d.perPlan ? PLANS : [{ id: "free" as const, label: "" }];
  return (
    <li className="grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-center">
      <span>
        <span className="block font-medium">{d.label}</span>
        <span className="block text-xs text-muted-foreground">Allowed: {fmt(d.min)} to {fmt(d.max)} {d.unit}</span>
      </span>
      <span className="flex flex-wrap items-center gap-3">
        {plans.map((p) => {
          const cur = getLimit(d.key, p.id), draft = drafts[p.id] ?? String(cur);
          const n = Number(draft), dirty = draft !== String(cur), bad = Number.isNaN(n) || n < d.min || n > d.max;
          return (
            <span key={p.id} className="flex items-center gap-2">
              {p.label && <span className="text-xs text-muted-foreground">{p.label}</span>}
              {edit ? <input type="number" step={Number.isInteger(d.min) && Number.isInteger(d.max) && d.max > 2 ? 1 : 0.05} value={draft} onChange={(e) => setDrafts({ ...drafts, [p.id]: e.target.value })}
                aria-label={`${d.label}${p.label ? `, ${p.label}` : ""}`} aria-invalid={bad} className={`h-9 w-24 rounded-md border bg-card px-2 text-sm tabular-nums outline-none focus:border-signal ${bad ? "border-danger" : "border-input"}`} />
                : <b className="tabular-nums">{fmt(cur)}</b>}
              <span className="text-sm text-muted-foreground">{d.unit}</span>
              {edit && dirty && <Button size="sm" disabled={bad} onClick={() => setConfirm({ plan: p.id, value: n })}>Save</Button>}
            </span>
          );
        })}
      </span>
      {confirm && <DecisionDialog open onOpenChange={(o) => { if (!o) { setConfirm(null); setDrafts({}); } }} title={`${d.label}: ${fmt(getLimit(d.key, confirm.plan as "free"))} → ${fmt(confirm.value)} ${d.unit}`}
        options={[{ key: "s", label: "Save", hint: "Applies from now on. Past events keep the old value." }]}
        onConfirm={(_, reason) => { const before = getLimit(d.key, confirm.plan as "free"); const v = setLimit(d.key, confirm.value, confirm.plan as "free"); logAdminAction(`Changed limit ${fmt(before)} → ${fmt(v)} ${d.unit}`, d.label, reason, "Rules", "/admin/rules#limits"); }} />}
    </li>
  );
}

export function PlatformLimits() {
  const { can } = useCan();
  const edit = can("settings");
  return (
    <section id="limits" aria-labelledby="limits-title" className="scroll-mt-24 space-y-4">
      <div>
        <h2 id="limits-title" className="text-lg font-semibold">Platform limits</h2>
        <p className="text-sm text-muted-foreground">Every number students and companies see in their messages comes from here.{!edit && <span className="ml-1 inline-flex items-center gap-1"><Lock className="size-3.5" />Only a Super admin can change them.</span>}</p>
      </div>
      {GROUPS.map((g) => (
        <section key={g.id} aria-labelledby={`lim-${g.id}`} className="overflow-hidden rounded-lg border border-card-border bg-card shadow-soft">
          <div className="border-b border-divider p-4"><h3 id={`lim-${g.id}`} className="font-semibold">{g.title}</h3><p className="text-sm text-muted-foreground">{g.text}</p></div>
          <ul className="divide-y divide-divider">{DEFAULT_LIMITS.filter((d) => d.group === g.id).map((d) => <Row key={d.key} d={d} edit={edit} />)}</ul>
        </section>
      ))}
    </section>
  );
}
