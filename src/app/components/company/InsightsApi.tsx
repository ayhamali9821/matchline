import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { FilterSelect } from "../ui/PageToolbar";
import { roleTitle } from "./HiringActions";
import { COMPANY_ROLES } from "../../data/hiring";
import { api } from "../../api/client";
import { cn } from "../../utils/cn";

// Company Insights in API mode: only numbers the backend really has. Each answers a question and
// comes with an action when something needs it.
type Stats = {
  eligible: number; applied: number; funnel: { stage: string; count: number; avgDaysToNext: number | null }[]; lost: { reason: string; count: number }[];
  scarce: { skill: string; min: number; heldPct: number; lowerAdds: number }[]; rating: number | null; ratingCount: number; trainingReviews: number; reviewsOnTimePct: number | null;
};
const LABEL: Record<string, string> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", matched: "Offer", in_training: "In training" };
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
function Section({ q, children, action }: { q: string; children: React.ReactNode; action?: string }) {
  return <section className={cn(card, "flex flex-col")}><h2 className="mb-3 font-semibold">{q}</h2>{children}
    {action && <p className="mt-3 flex items-start gap-2 rounded-md bg-signal-tint p-3 text-sm text-signal"><ArrowRight className="mt-0.5 size-4 shrink-0" />{action}</p>}</section>;
}
const Empty = ({ children }: { children: React.ReactNode }) => <p className="text-sm text-muted-foreground">{children}</p>;

export function InsightsApi() {
  const [params, setParams] = useSearchParams();
  const role = COMPANY_ROLES.includes(params.get("role") ?? "") ? params.get("role")! : "all";
  const [r, setR] = useState<Stats | null>(null), [error, setError] = useState("");
  useEffect(() => {
    setR(null); setError("");
    api<Stats>(`/company/insights${role === "all" ? "" : `?opportunity=${role}`}`).then(setR).catch((e) => setError((e as Error).message));
  }, [role]);
  const pick = (v: string) => { const n = new URLSearchParams(params); if (v === "all") n.delete("role"); else n.set("role", v); setParams(n, { replace: true }); };

  const reached = r?.funnel.filter((f) => f.count > 0) ?? [];
  const slowest = [...reached].filter((f) => f.avgDaysToNext !== null).sort((a, b) => b.avgDaysToNext! - a.avgDaysToNext!)[0];
  const attention = r ? [
    slowest && slowest.avgDaysToNext! >= 5 && `You take ${slowest.avgDaysToNext} days at "${LABEL[slowest.stage]}". Students who wait long are more likely to withdraw.`,
    r.reviewsOnTimePct !== null && r.reviewsOnTimePct < 100 && `${100 - r.reviewsOnTimePct}% of your training reviews were late. It shows on your company page.`,
    role !== "all" && r.eligible < 10 && `Only ${r.eligible} student${r.eligible === 1 ? "" : "s"} reach${r.eligible === 1 ? "es" : ""} your threshold for ${roleTitle(role)}.`,
  ].filter(Boolean) as string[] : [];
  const first = r?.funnel[0]?.count || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        <FilterSelect label="Role" value={role} onChange={pick} options={[["all", "All my roles"] as [string, string], ...COMPANY_ROLES.map((id) => [id, roleTitle(id)] as [string, string])]} />
      </div>
      {error && <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-sm text-danger">{error}</p>}
      {!r && !error && <p className="text-center text-sm text-muted-foreground">Loading…</p>}
      {r && <>
        {attention.length > 0 && (
          <section role="status" className="space-y-1 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
            <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Needs attention</p>
            {attention.map((x) => <p key={x} className="pl-6">{x}</p>)}
          </section>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          <Section q="Is this role reaching the right students?" action={r.eligible > 0 && r.applied / r.eligible < 0.1 ? "Few of the students who match have applied. Make the summary concrete and show the pay." : undefined}>
            <dl className="grid flex-1 grid-cols-2 content-center divide-x divide-divider py-4 text-center">
              {([["Match your threshold", r.eligible], ["Applied", r.applied]] as const).map(([k, v]) => (
                <div key={k} className="flex flex-col-reverse items-center gap-1 px-2"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-[clamp(2rem,5vw,3rem)] font-bold leading-none tabular-nums">{v}</dd></div>))}
            </dl>
          </Section>

          <Section q="Where do candidates get stuck?" action={slowest && slowest.avgDaysToNext! >= 5 ? `Answer "${LABEL[slowest.stage]}" faster; aim for under 3 days.` : undefined}>
            {r.funnel[0].count === 0 ? <Empty>No applications yet.</Empty> : <>
              <ul className="space-y-2">{r.funnel.map((f) => (
                <li key={f.stage} className="grid grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-3 text-sm">
                  <span>{LABEL[f.stage]}</span>
                  <span className="h-2 rounded-full bg-muted"><span className="block h-full rounded-full bg-signal" style={{ width: `${(f.count / first) * 100}%` }} /></span>
                  <span className="text-right tabular-nums">{f.count}{f.avgDaysToNext !== null && <span className="text-muted-foreground"> · {f.avgDaysToNext}d</span>}</span>
                </li>))}</ul>
              <p className="mt-2 text-xs text-muted-foreground">Number who reached each stage · average days before they moved on.</p>
            </>}
          </Section>

          <Section q="Why do you lose candidates?">
            {r.lost.length === 0 ? <Empty>No one has withdrawn or declined an offer.</Empty>
              : <ul className="space-y-1.5 text-sm">{r.lost.map((l) => <li key={l.reason} className="flex justify-between gap-3"><span>{l.reason}</span><span className="tabular-nums text-muted-foreground">{l.count}</span></li>)}</ul>}
          </Section>

          <Section q="Which skills are hard to find?" action={r.scarce[0] && r.scarce[0].lowerAdds > 0 ? `Lowering ${r.scarce[0].skill} to ${r.scarce[0].min - 1} adds about ${r.scarce[0].lowerAdds} students.` : undefined}>
            {role === "all" ? <Empty>Pick one role to see its skills.</Empty> : r.scarce.length === 0 ? <Empty>This role asks for no technical skills.</Empty> : <>
              <ul className="space-y-1.5 text-sm">{r.scarce.map((k) => <li key={k.skill}><b>{k.skill} {k.min}+</b> is held by <b>{k.heldPct}%</b> of students.</li>)}</ul>
              <Link to={`/company/opportunities/${role}/edit`} className="mt-2 inline-block text-sm underline underline-offset-2">Edit the role</Link>
            </>}
          </Section>

          <Section q="How do students rate you?">
            {r.ratingCount === 0 ? <Empty>No published reviews yet.</Empty>
              : <p className="text-3xl font-bold tabular-nums">{r.rating?.toFixed(1)} <span className="text-base font-normal text-muted-foreground">/ 5 from {r.ratingCount} review{r.ratingCount > 1 ? "s" : ""}</span></p>}
            <Link to="/company/feedback?tab=students" className="mt-2 inline-block text-sm underline underline-offset-2">Read the reviews</Link>
          </Section>

          <Section q="Are your training reviews on time?">
            {r.trainingReviews === 0 ? <Empty>No training reviews yet.</Empty>
              : <p className={cn("text-3xl font-bold tabular-nums", r.reviewsOnTimePct! < 100 && "text-danger")}>{r.reviewsOnTimePct}% <span className="text-base font-normal text-muted-foreground">of {r.trainingReviews} on time</span></p>}
            <p className="mt-2 text-xs text-muted-foreground">The Matchline team sees the same numbers.</p>
          </Section>
        </div>
      </>}
    </div>
  );
}
