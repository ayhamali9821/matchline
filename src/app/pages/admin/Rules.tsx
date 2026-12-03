import React, { useState } from "react";
import { toast } from "sonner";
import { Switch } from "../../components/ui/switch";
import { Button } from "../../components/ui/button";
import { ModeratorNote, useCan } from "../../components/admin/AdminKit";
import { adminApiMode, updateRule, useAdmin, type Rule } from "../../data/admin";
import { cn } from "../../utils/cn";
import { PlatformLimits } from "../../components/admin/PlatformLimits";

// Rules (plan section 10): every rule that raises an alert or a flag, in one place.
// Each shows how many items it matched in the last 30 days, so the admin can see if it is
// too loose or too strict. Every change is written to the audit log.

const GROUPS: { id: Rule["group"]; anchor: string; text: string }[] = [
  { id: "Verification risk", anchor: "verification", text: "Sets the risk badge on companies waiting for verification." },
  { id: "Feedback flags", anchor: "feedback", text: "Feedback that matches one of these waits in Flagged. Everything else publishes on its own." },
  { id: "Credibility", anchor: "credibility", text: "When a student or a company shows up in Credibility & Flags." },
  { id: "Dashboard alerts", anchor: "dashboard", text: "Alerts and the health strip on the dashboard." },
];

function RuleRow({ r, edit }: { r: Rule; edit: boolean }) {
  const [v, setV] = useState(String(r.value));
  const numeric = typeof r.value === "number";
  const changed = v !== String(r.value);
  return (
    <li className={cn("grid gap-3 p-4 md:grid-cols-[minmax(0,1fr)_14rem_7rem_auto] md:items-center", !r.on && "opacity-60")}>
      <span>
        <span className="block font-medium">{r.name}</span>
        <span className="block text-sm text-muted-foreground">{r.check}</span>
        <span className="block text-xs text-muted-foreground">Shows in: {r.shows}</span>
      </span>
      <span className="flex items-center gap-2">
        {numeric && edit ? <>
          <input type="number" min={1} value={v} onChange={(e) => setV(e.target.value)} aria-label={`${r.name} value`} className="h-9 w-20 rounded-md border border-input bg-card px-2 text-sm tabular-nums outline-none focus:border-signal" />
          <span className="text-sm text-muted-foreground">{r.unit}</span>
          {changed && <Button size="sm" onClick={() => { updateRule(r.id, { value: Number(v) }); toast.success("Rule updated"); }}>Save</Button>}
        </> : <span className="text-sm"><b>{r.value}</b> {r.unit}</span>}
      </span>
      {adminApiMode() ? <span /> : <span className="text-sm tabular-nums text-muted-foreground"><b className="text-foreground">{r.matched}</b> matched<span className="block text-xs">last 30 days</span></span>}
      <Switch checked={r.on} disabled={!edit} onCheckedChange={(on) => { updateRule(r.id, { on }); toast(`${r.name} turned ${on ? "on" : "off"}`); }} aria-label={`${r.name} on or off`} />
    </li>
  );
}

export function AdminRules() {
  const a = useAdmin();
  const { can } = useCan();
  return (
    <div className="space-y-6">
      {!can("rules") && <ModeratorNote />}
      {GROUPS.map((g) => (
        <section key={g.id} id={g.anchor} aria-labelledby={`${g.anchor}-title`} className="scroll-mt-24 overflow-hidden rounded-lg border border-card-border bg-card shadow-soft">
          <div className="border-b border-divider p-4">
            <h2 id={`${g.anchor}-title`} className="font-semibold">{g.id}</h2>
            <p className="text-sm text-muted-foreground">{g.text}</p>
          </div>
          <ul className="divide-y divide-divider">{a.rules.filter((r) => r.group === g.id).map((r) => <RuleRow key={r.id + String(r.value)} r={r} edit={can("rules")} />)}</ul>
        </section>
      ))}
      <PlatformLimits />
    </div>
  );
}
