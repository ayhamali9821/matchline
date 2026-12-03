import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { PageTabs, FilterSelect } from "../../components/ui/PageToolbar";
import { Badge } from "../../components/ui/Badge";
import { KpiCard } from "../../components/ui/KpiCard";
import { AdminTable, fmtDate, useParam } from "../../components/admin/AdminKit";
import { AssessmentTab } from "./Assessment";
import * as MOCK from "../../data/algorithm";
import { ASSESSMENT_VERSION } from "../../data/algorithm";
import { api, apiEnabled } from "../../api/client";
import { VersionEditor, type AlgoData } from "../../components/admin/VersionEditor";
import { cn } from "../../utils/cn";

// Algorithm (plan V2 admin 7; replaces Assessment). Shows whether the three algorithms work:
// matching, the soft-skill assessment and the skill rating system. View only; the backend computes.

type Tab = "matching" | "assessment" | "ratings" | "versions";
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function Bar({ value, max = 100, tone = "signal" }: { value: number; max?: number; tone?: "signal" | "ink" | "danger" }) {
  return <span className="block h-2 rounded-full bg-muted"><span className={cn("block h-full rounded-full", tone === "signal" ? "bg-signal" : tone === "danger" ? "bg-danger" : "bg-foreground")} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></span>;
}

export function AdminAlgorithm() {
  const [tab, setTab] = useParam("tab", "matching");
  const [period, setPeriod] = useParam("period", "90");
  const [field, setField] = useParam("field", "any");
  const [data, setData] = useState<AlgoData | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => { if (apiEnabled) api<AlgoData>(`/admin/algorithm?period=${period}`).then(setData).catch(() => setData(null)); }, [period, tick]);
  // API mode shows the backend's numbers; the assessment comparison waits for company soft-skill ratings.
  const MATCH_BANDS = data?.matchBands ?? MOCK.MATCH_BANDS, GAP_SKILLS = data?.gapSkills ?? MOCK.GAP_SKILLS, SELF_VS_VERIFIED = data?.selfVsVerified ?? MOCK.SELF_VS_VERIFIED;
  const SR = data?.ratingStats ?? MOCK.SKILL_RATING_STATS, ASSESS_VS_COMPANY = apiEnabled ? [] : MOCK.ASSESS_VS_COMPANY;
  const VERSIONS = data?.versions ?? MOCK.VERSIONS;
  const top = MATCH_BANDS[0];
  const matchingSuccess = pct(top.offered, top.applied);
  const reliability = !ASSESS_VS_COMPANY.length ? 0 : Math.round(100 - ASSESS_VS_COMPANY.reduce((n, r) => n + Math.abs(r.assessment - r.companies), 0) / ASSESS_VS_COMPANY.length * 2);
  const selfAccuracy = !SELF_VS_VERIFIED.length ? 0 : Math.round(100 - (SELF_VS_VERIFIED.reduce((n, r) => n + r.gap, 0) / SELF_VS_VERIFIED.length) * 10);
  const offerRates = MATCH_BANDS.map((b) => pct(b.offered, b.applied));
  const separates = offerRates.every((r, i) => i === 0 || r < offerRates[i - 1]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard label="Matching success" value={`${matchingSuccess}%`} hint="Students with 80%+ match who got an offer" onClick={() => setTab("matching")} />
        <KpiCard label="Assessment reliability" value={ASSESS_VS_COMPANY.length ? `${reliability}%` : "—"} hint="How close the assessment is to companies' ratings" onClick={() => setTab("assessment")} />
        <KpiCard label="Self-rating accuracy" value={`${selfAccuracy}%`} hint="How close students' own levels are to verified ones" onClick={() => setTab("ratings")} />
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <FilterSelect label="Period" value={period} onChange={setPeriod} options={[["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last year"]]} />
        <FilterSelect label="Field" value={field} onChange={setField} options={[["any", "All fields"], ["it", "IT"], ["marketing", "Marketing & social media"], ["media", "Media & PR"], ["design", "Design"], ["business", "Business & accounting"]]} />
      </div>
      <PageTabs label="Algorithm sections" value={tab as Tab} onChange={setTab}
        tabs={[{ id: "matching", label: "Matching" }, { id: "assessment", label: "Assessment" }, { id: "ratings", label: "Skill ratings" }, { id: "versions", label: "Versions & changes" }]} />

      {tab === "matching" && <>
        {!separates && <p role="status" className="flex items-center gap-2 rounded-lg bg-status-waiting-bg p-4 text-sm text-status-waiting"><AlertTriangle className="size-4" />Lower match bands are hired as often as higher ones. Check the default weights.</p>}
        <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <h2 className="font-semibold">Does a higher match lead to better outcomes?</h2>
          <p className="mb-4 text-sm text-muted-foreground">If matching works, every column falls as the match falls.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Match</th><th className="pb-2 font-medium">Applied</th><th className="pb-2 font-medium">Interviewed</th><th className="pb-2 font-medium">Got an offer</th><th className="pb-2 font-medium">Training success</th></tr></thead>
              <tbody className="divide-y divide-divider">
                {MATCH_BANDS.map((b) => (
                  <tr key={b.band}>
                    <td className="py-3 font-semibold">{b.band}</td>
                    <td className="py-3 tabular-nums">{b.applied}</td>
                    {[pct(b.interviewed, b.applied), pct(b.offered, b.applied), b.trainingSuccess].map((v, i) => (
                      <td key={i} className="py-3 pr-4"><span className="flex items-center gap-2"><span className="w-10 tabular-nums">{v}%</span><span className="w-24"><Bar value={v} /></span></span></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
        <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <h2 className="font-semibold">Skills where companies find the most gaps</h2>
          <ul className="mt-3 space-y-2">{GAP_SKILLS.map((g) => (
            <li key={g.skill} className="grid grid-cols-[8rem_minmax(0,1fr)_9rem] items-center gap-3 text-sm"><span className="font-medium">{g.skill}</span><Bar value={g.gapPct} max={50} tone="danger" /><span className="text-muted-foreground">{g.gapPct}% of {g.interviews} interviews</span></li>
          ))}</ul>
        </section>
      </>}

      {tab === "assessment" && <>
        <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <div className="flex flex-wrap items-baseline justify-between gap-2"><h2 className="font-semibold">Assessment vs companies</h2><span className="text-sm text-muted-foreground">Assessment version {ASSESSMENT_VERSION}</span></div>
          <p className="mb-4 text-sm text-muted-foreground">For the 6 soft skills companies can see in an interview. A big gap means the scenarios score higher or lower than real behaviour.</p>
          {!ASSESS_VS_COMPANY.length && <p className="text-sm text-muted-foreground">Not enough data yet. This fills in once companies rate soft skills in interviews.</p>}
          <ul className="space-y-3">{ASSESS_VS_COMPANY.map((r) => { const gap = r.assessment - r.companies; return (
            <li key={r.skill} className="grid items-center gap-2 text-sm sm:grid-cols-[12rem_minmax(0,1fr)_7rem]">
              <span className={cn("font-medium", Math.abs(gap) >= 10 && "text-danger")}>{r.skill}</span>
              <span className="space-y-1"><Bar value={r.assessment} tone="ink" /><Bar value={r.companies} /></span>
              <span className="tabular-nums text-muted-foreground">{r.assessment} vs {r.companies} ({gap > 0 ? "+" : ""}{gap})</span>
            </li>); })}</ul>
          <p className="mt-3 flex gap-4 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><span className="inline-block h-2 w-4 rounded-full bg-foreground" />Assessment</span><span className="inline-flex items-center gap-1.5"><span className="inline-block h-2 w-4 rounded-full bg-signal" />Companies</span></p>
        </section>
        <AssessmentTab />
      </>}

      {tab === "ratings" && <>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Raises" value={SR.raises} hint={`${pct(SR.raisesLoweredAgain, SR.raises)}% lowered again by companies`} />
          <KpiCard label="Appeals accepted" value={`${pct(SR.appealsAccepted, SR.appeals)}%`} hint={`${SR.appealsAccepted} of ${SR.appeals}. High means ratings or drops are too harsh`} />
          <KpiCard label="Effect of company weights" value={`${SR.avgDropFullWeight} → ${SR.avgDropWeighted}`} hint="Average drop in levels, before and after weights" />
          <KpiCard label="Locked skills" value={SR.locked} />
        </div>
        <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <h2 className="font-semibold">How far students overrate themselves</h2>
          <p className="mb-4 text-sm text-muted-foreground">Average levels between the student's own rating and the verified level, by field.</p>
          <ul className="space-y-2">{SELF_VS_VERIFIED.map((r) => (
            <li key={r.field} className="grid grid-cols-[12rem_minmax(0,1fr)_4rem] items-center gap-3 text-sm"><span className="font-medium">{r.field}</span><Bar value={r.gap} max={3} tone={r.gap >= 1.5 ? "danger" : "signal"} /><span className="tabular-nums">+{r.gap}</span></li>
          ))}</ul>
        </section>
      </>}

      {tab === "versions" && data && <VersionEditor data={data} onDone={() => setTick((n) => n + 1)} />}
      {tab === "versions" && (
        <AdminTable label="Versions and changes" rows={VERSIONS.map((v, i) => ({ id: String(i), ...v, active: "active" in v && v.active }))} columns={[
          { key: "a", label: "When", className: "md:w-32", render: (v) => <span className="text-muted-foreground">{fmtDate(v.at)}</span> },
          { key: "w", label: "What changed", render: (v) => <span className="font-medium">{v.what}{v.active && <Badge variant="status-positive" className="ml-2">Active</Badge>}</span> },
          { key: "e", label: "Effect", render: (v) => <span className="text-muted-foreground">{v.effect}</span> },
        ]} />
      )}
    </div>
  );
}
