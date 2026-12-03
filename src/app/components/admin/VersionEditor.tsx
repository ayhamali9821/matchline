import React, { useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { DecisionDialog, useCan } from "./AdminKit";
import { api } from "../../api/client";

// Algorithm › Versions (API mode): change the matching settings, preview what the change does to
// every current score, then activate it as a new version. Nothing changes for students until then.

export type AlgoData = {
  matchBands: { band: string; applied: number; interviewed: number; offered: number; trainingSuccess: number }[];
  gapSkills: { skill: string; interviews: number; gapPct: number }[];
  selfVsVerified: { field: string; gap: number }[];
  ratingStats: { raises: number; raisesLoweredAgain: number; appeals: number; appealsAccepted: number; avgDropFullWeight: number; avgDropWeighted: number; locked: number };
  versions: { id: number; at: string; what: string; effect: string; active: boolean }[];
  settings: Record<string, number>;
  ranges: Record<string, [number, number]>;
};
type Preview = { pairs: number; up: number; down: number; same: number; avgChange: number; nowVisible: number; nowHidden: number; examples: { role: string; before: number; after: number }[] };

const LABELS: Record<string, string> = {
  "match.self_rated_penalty": "Penalty for self-rated skills (levels)",
  "match.above_min_bonus": "Bonus per level above the minimum",
  "match.technical_max": "Technical fit, highest",
  "match.soft_max": "Soft fit, highest",
  "match.required_gap_cap_levels": "Required skill gap that caps the match (levels)",
  "match.required_cap": "Match cap when a required skill is far off (%)",
  "match.preferred_missing_fit": "Fit for a missing preferred skill",
  "match.soft_step_points": "Soft skill step (points)",
  "match.other_track_min": "Match needed outside the student's track (%)",
};

export function VersionEditor({ data, onDone }: { data: AlgoData; onDone: () => void }) {
  const { can } = useCan();
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const changed = Object.fromEntries(Object.entries(draft).filter(([k, v]) => v !== "" && Number(v) !== data.settings[k]).map(([k, v]) => [k, Number(v)]));
  const bad = Object.entries(changed).find(([k, v]) => Number.isNaN(v) || v < data.ranges[k][0] || v > data.ranges[k][1]);
  const n = Object.keys(changed).length;
  const edit = (k: string, v: string) => { setDraft({ ...draft, [k]: v }); setPreview(null); };
  const run = async () => {
    setBusy(true);
    try { setPreview(await api<Preview>("/admin/algorithm/preview", { method: "POST", body: { settings: changed } })); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Preview failed."); }
    finally { setBusy(false); }
  };
  const activate = async (reason: string) => {
    setBusy(true);
    try { const v = await api<{ id: number }>("/admin/algorithm/versions", { method: "POST", body: { settings: changed, reason } }); toast.success(`Version ${v.id} is active. Scores were recalculated.`); setDraft({}); setPreview(null); setConfirm(false); onDone(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't activate."); }
    finally { setBusy(false); }
  };
  return (
    <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
      <h2 className="font-semibold">Change the matching settings</h2>
      <p className="mb-4 text-sm text-muted-foreground">Preview first: it scores every student against every open role both ways. Students see nothing until you activate.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {Object.keys(data.ranges).map((k) => {
          const [lo, hi] = data.ranges[k], v = draft[k] ?? String(data.settings[k]);
          return (
            <li key={k}>
              <label className="block text-sm">
                <span className="mb-1 block font-medium">{LABELS[k] ?? k}</span>
                <span className="flex items-center gap-2">
                  <input type="number" step="any" min={lo} max={hi} value={v} disabled={!can("rules")} onChange={(e) => edit(k, e.target.value)}
                    className="h-9 w-28 rounded-md border border-input bg-card px-2 tabular-nums outline-none focus:border-signal" />
                  <span className="text-xs text-muted-foreground">{lo}–{hi}{k in changed && <> · now {data.settings[k]}</>}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {bad && <p role="alert" className="mt-3 text-sm text-danger">{LABELS[bad[0]] ?? bad[0]} must be between {data.ranges[bad[0]][0]} and {data.ranges[bad[0]][1]}.</p>}
      {preview && (
        <div role="status" className="mt-4 rounded-lg bg-muted p-4 text-sm">
          <p className="font-medium">Of {preview.pairs} student–role scores: {preview.up} go up, {preview.down} go down, {preview.same} stay the same. Average change {preview.avgChange > 0 ? "+" : ""}{preview.avgChange} points.</p>
          <p className="text-muted-foreground">{preview.nowVisible} would start showing in students' matches, {preview.nowHidden} would stop.</p>
          {preview.examples.length > 0 && <ul className="mt-2 space-y-1">{preview.examples.map((x, i) => <li key={i} className="tabular-nums">{x.role}: {x.before}% → {x.after}%</li>)}</ul>}
        </div>
      )}
      {can("rules") && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="quiet" disabled={!n || !!bad || busy} onClick={run}>Preview {n ? `(${n} change${n > 1 ? "s" : ""})` : ""}</Button>
          <Button disabled={!preview || busy} onClick={() => setConfirm(true)}>Activate as a new version</Button>
          {n > 0 && <Button variant="quiet" onClick={() => { setDraft({}); setPreview(null); }}>Reset</Button>}
        </div>
      )}
      <DecisionDialog open={confirm} onOpenChange={setConfirm} title="Activate a new matching version?" confirmLabel="Activate"
        options={[{ key: "go", label: "Activate and recalculate every score", tone: "primary" }]} onConfirm={(_, reason) => void activate(reason)}>
        <p className="text-sm text-muted-foreground">Every student's match changes right away. The old version stays in the list.</p>
      </DecisionDialog>
    </section>
  );
}
