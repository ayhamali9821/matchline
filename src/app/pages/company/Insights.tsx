import React from "react";
import { Link, useSearchParams } from "react-router";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { FilterSelect } from "../../components/ui/PageToolbar";
import { roleTitle } from "../../components/company/HiringActions";
import { COMPANY_ID, COMPANY_ROLES } from "../../data/hiring";
import { companyStats, useAdmin } from "../../data/admin";
import { cn } from "../../utils/cn";
import { apiEnabled } from "../../api/client";
import { InsightsApi } from "../../components/company/InsightsApi";

// Company Insights (plan V2 company 7). Every number answers a question and comes with an action;
// no vanity charts. The backend computes these; mock values shaped like its response.

type RoleStats = { eligible: number; viewed: number; applied: number; funnel: [string, number, number][]; lost: [string, number][]; scarce: { skill: string; level: number; heldPct: number; lowerTo: number; adds: number } };
const ROLES: Record<string, RoleStats> = {
  o1: { eligible: 64, viewed: 210, applied: 42, funnel: [["Applied", 42, 2], ["Shortlisted", 18, 6], ["Interview", 8, 3], ["Offer", 3, 2], ["Accepted", 2, 0]], lost: [["Accepted another offer", 3], ["The role isn't what I expected", 2], ["Timing doesn't suit me", 1]], scarce: { skill: "SQL", level: 7, heldPct: 4, lowerTo: 6, adds: 31 } },
  o3: { eligible: 22, viewed: 140, applied: 9, funnel: [["Applied", 9, 1], ["Shortlisted", 5, 2], ["Interview", 3, 4], ["Offer", 0, 0], ["Accepted", 0, 0]], lost: [["Location or work mode doesn't suit me", 2]], scarce: { skill: "Docker", level: 6, heldPct: 7, lowerTo: 5, adds: 18 } },
  o4: { eligible: 41, viewed: 96, applied: 31, funnel: [["Applied", 31, 3], ["Shortlisted", 9, 5], ["Interview", 4, 2], ["Offer", 1, 1], ["Accepted", 1, 0]], lost: [["Personal reasons", 1]], scarce: { skill: "Figma", level: 7, heldPct: 11, lowerTo: 6, adds: 12 } },
};
function CountUp({ to }: { to: number }) {
  const [n, setN] = React.useState(to);
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(to); return; }
    let raf = 0; const t0 = performance.now(), dur = 900;
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / dur); setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{n}</>;
}
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
function Section({ q, children, action }: { q: string; children: React.ReactNode; action?: React.ReactNode }) {
  return <section className={cn(card, "flex flex-col")}><h2 className="mb-3 font-semibold">{q}</h2>{children}{action && <p className="mt-3 flex items-start gap-2 rounded-md bg-signal-tint p-3 text-sm text-signal"><ArrowRight className="mt-0.5 size-4 shrink-0" />{action}</p>}</section>;
}

export function CompanyInsights() {
  return apiEnabled ? <InsightsApi /> : <InsightsDemo />;
}

function InsightsDemo() {
  const [params, setParams] = useSearchParams();
  const role = params.get("role") ?? "o1";
  const period = params.get("period") ?? "90";
  const set = (k: string, v: string) => { const n = new URLSearchParams(params); n.set(k, v); setParams(n, { replace: true }); };
  const a = useAdmin();
  const st = companyStats(a, COMPANY_ID);
  const r = ROLES[role] ?? ROLES.o1;
  const viewToApply = Math.round((r.applied / r.viewed) * 100);
  const slowest = [...r.funnel].sort((x, y) => y[2] - x[2])[0];
  const attention = [
    slowest[2] >= 5 && `You take ${slowest[2]} days at "${slowest[0]}". Students who wait over 5 days withdraw twice as often.`,
    viewToApply < 20 && `Only ${viewToApply}% of students who view ${roleTitle(role)} apply. Check the summary and the pay field.`,
    st.onTime !== null && st.onTime < 100 && `${100 - st.onTime}% of your training reviews were late. It shows on your company page.`,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-center gap-2">
        <FilterSelect label="Role" value={role} onChange={(v) => set("role", v)} options={COMPANY_ROLES.map((id) => [id, roleTitle(id)] as [string, string])} />
        <FilterSelect label="Period" value={period} onChange={(v) => set("period", v)} options={[["30", "Last 30 days"], ["90", "Last 90 days"], ["365", "Last year"]]} />
      </div>

      {attention.length > 0 && (
        <section role="status" className="space-y-1 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Needs attention</p>
          {attention.map((x) => <p key={x} className="pl-6">{x}</p>)}
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section q="Is this role reaching the right students?" action={viewToApply < 20 ? "Few apply after viewing. Make the summary concrete and show the pay." : undefined}>
          <dl className="grid flex-1 grid-cols-3 content-center divide-x divide-divider py-4 text-center">
            {([["Match your threshold", r.eligible], ["Viewed it", r.viewed], ["Applied", r.applied]] as const).map(([k, v]) => (
              <div key={k} className="flex flex-col-reverse items-center gap-1 px-2"><dt className="text-sm text-muted-foreground">{k}</dt><dd className="text-[clamp(2rem,5vw,3rem)] font-bold leading-none tabular-nums"><CountUp to={v} /></dd></div>))}
          </dl>
        </Section>

        <Section q="Where do candidates get stuck?" action={slowest[2] >= 5 ? `Answer "${slowest[0]}" faster; aim for under 3 days.` : undefined}>
          <ul className="space-y-2">{r.funnel.map(([stage, n, days], i) => (
            <li key={stage} className="grid grid-cols-[6.5rem_minmax(0,1fr)_5.5rem] items-center gap-3 text-sm">
              <span>{stage}</span>
              <span className="h-2 rounded-full bg-muted"><span className="block h-full rounded-full bg-signal" style={{ width: `${(n / r.funnel[0][1]) * 100}%` }} /></span>
              <span className="text-right tabular-nums">{n}{i > 0 && <span className="text-muted-foreground"> · {days}d</span>}</span>
            </li>))}</ul>
          <p className="mt-2 text-xs text-muted-foreground">Number at each stage · your average days to move them on.</p>
        </Section>

        <Section q="Why do you lose candidates?" action={r.lost.some(([why]) => why.includes("expected")) ? "Some students said the role wasn't what they expected. Make the description match the interview." : undefined}>
          <ul className="space-y-1.5 text-sm">{r.lost.map(([why, n]) => <li key={why} className="flex justify-between gap-3"><span>{why}</span><span className="tabular-nums text-muted-foreground">{n}</span></li>)}</ul>
        </Section>

        <Section q="Which skills are hard to find?" action={`Lowering ${r.scarce.skill} to ${r.scarce.lowerTo} adds about ${r.scarce.adds} students.`}>
          <p className="text-sm"><b>{r.scarce.skill} {r.scarce.level}+</b> is held by only <b>{r.scarce.heldPct}%</b> of students in your tracks.</p>
          <Link to="/company/opportunities" className="mt-2 inline-block text-sm underline underline-offset-2">Edit the role</Link>
        </Section>

        <Section q="How accurate are your interview ratings?" action={st.accuracy !== null && st.accuracy < 70 ? "Several hires did worse in training than your interview said. Check what you test for." : undefined}>
          <dl className="grid grid-cols-3 gap-3 text-center">
            <div><dt className="text-xs text-muted-foreground">Interview accuracy</dt><dd className="text-2xl font-bold tabular-nums">{st.accuracy === null ? "–" : `${st.accuracy}%`}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Reviews on time</dt><dd className={cn("text-2xl font-bold tabular-nums", st.onTime !== null && st.onTime < 100 && "text-danger")}>{st.onTime === null ? "–" : `${st.onTime}%`}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Skills you rated lower</dt><dd className="text-2xl font-bold tabular-nums">{st.loweredPct}%</dd></div>
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">The Matchline team sees the same numbers. Accurate companies' ratings count more.</p>
        </Section>

        <Section q="How do students rate you?">
          <p className="text-3xl font-bold tabular-nums">3.7 <span className="text-base font-normal text-muted-foreground">/ 5 from 3 reviews</span></p>
          <p className="mt-1 text-sm text-muted-foreground">Most mentioned: "kind interviewers", "role didn't match the interview".</p>
          <Link to="/company/feedback?tab=students" className="mt-2 inline-block text-sm underline underline-offset-2">Read the reviews</Link>
        </Section>
      </div>

      <Section q="Did posting again help?" action="Applicants match better this time (84% vs 78%) after lowering the SQL level. Keep it.">
        <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-sm">
          <thead><tr className="text-left text-xs text-muted-foreground"><th className="pb-2 font-medium">Frontend Engineering Intern</th><th className="pb-2 font-medium">Applied</th><th className="pb-2 font-medium">Avg match</th><th className="pb-2 font-medium">Hired</th></tr></thead>
          <tbody className="divide-y divide-divider"><tr><td className="py-2">February</td><td>61</td><td>78%</td><td>3</td></tr><tr><td className="py-2">May (now)</td><td>42 so far</td><td>84%</td><td>—</td></tr></tbody>
        </table></div>
      </Section>
    </div>
  );
}
