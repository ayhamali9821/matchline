import React, { useState } from "react";
import { Link, useNavigate } from "react-router";
import { MOCK_TODAY } from "../../data/opportunityDetails";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { KpiCard } from "../../components/ui/KpiCard";
import { Badge } from "../../components/ui/Badge";
import { Waiting, fmtDateTime, toggleIn } from "../../components/admin/AdminKit";
import { isLate, openCounts, platform, riskOf, useAdmin, workQueue, ASSESSMENT, type QueueKind } from "../../data/admin";
import { cn } from "../../utils/cn";
const weekAgo = (() => { const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() - 6); return d.toISOString().slice(0, 10); })();

// Admin dashboard, layout C (plan section 1): "Needs you now" and the work queue on top,
// rule-based alerts, three rows of numbers, a 2-number health strip, this month's funnel
// and recent activity. No week-over-week arrows and no company reply time.

const KINDS: QueueKind[] = ["Companies", "Students", "Feedback", "Requests", "Credibility", "Accounts", "Reports", "Late"];

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title}>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">{title}</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{children}</div>
    </section>
  );
}

export function AdminDashboard() {
  const a = useAdmin();
  const navigate = useNavigate();
  const [kinds, setKinds] = useState<QueueKind[]>([]);
  const queue = workQueue(a);
  const n = openCounts(a);
  const shown = queue.filter((q) => kinds.length === 0 || kinds.includes(q.kind));
  const late = queue.filter((q) => isLate(q.at));
  const oldest = queue[0];
  const rule = (id: string) => a.rules.find((r) => r.id === id)!;

  // Rule-based alerts (Rules page → Dashboard alerts)
  const alerts: { text: string; to: string }[] = [];
  if (rule("ru14").on && late.length) alerts.push({ text: `${late.length} case${late.length === 1 ? " is" : "s are"} waiting over ${rule("ru14").value} hours.`, to: "/admin/dashboard#queue" });
  const high = a.companies.filter((c) => c.status === "Pending" && riskOf(c).level === "High");
  if (high.length) alerts.push({ text: `${high.length} high-risk compan${high.length === 1 ? "y is" : "ies are"} waiting for verification.`, to: "/admin/verification?sort=risk" });
  const locked = a.flags.filter((f) => f.status === "Open" && f.signal === "Locked").length;
  if (rule("ru9").on && locked) alerts.push({ text: `${locked} student skill${locked === 1 ? " was" : "s were"} locked after ${rule("ru9").value} strikes.`, to: "/admin/credibility?chip=Locked" });
  const closing = platform?.health ? platform.health.closing : rule("ru13").matched;
  if (rule("ru13").on && closing) alerts.push({ text: `${closing} role${closing === 1 ? "" : "s"} close within ${rule("ru13").value} days with seats still open.`, to: "/admin/rules" });

  const funnel = [
    { label: "Signed up", n: 184 }, { label: "Finished assessment", n: 151 }, { label: "Applied", n: 97 }, { label: "Interviewed", n: 41 }, { label: "Offer accepted", n: 12 },
  ];
  const kindCount = (k: QueueKind) => queue.filter((q) => q.kind === k).length;

  return (
    <div className="space-y-8">
      {/* Needs you now + work queue */}
      <section id="queue" className="grid grid-cols-1 gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]" aria-label="Work queue">
        <div className="flex flex-col justify-between gap-4 rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <div>
            <p className="text-sm text-muted-foreground">Needs you now</p>
            <p className="text-5xl font-bold tabular-nums">{queue.length}</p>
            <p className="text-sm text-muted-foreground">open cases</p>
            {late.length > 0 && <p className="mt-3 text-sm font-semibold text-danger">{late.length} over 48 hours</p>}
            <ul className="mt-4 space-y-1.5 border-t border-divider pt-4 text-sm">
              {KINDS.filter((k) => kindCount(k)).map((k) => {
                const l = queue.filter((q) => q.kind === k && isLate(q.at)).length;
                return <li key={k} className="flex justify-between gap-2"><span className="text-muted-foreground">{k}</span><span className="tabular-nums">{kindCount(k)}{l > 0 && <span className="ml-1.5 text-xs text-danger">{l} late</span>}</span></li>;
              })}
            </ul>
          </div>
          {oldest && <Button onClick={() => navigate(oldest.to)}>Start with the oldest<ArrowRight className="size-4" /></Button>}
        </div>
        <div className="min-w-0 rounded-lg border border-card-border bg-card shadow-soft">
          <div className="flex flex-wrap gap-2 border-b border-divider p-3">
            <button type="button" aria-pressed={kinds.length === 0} onClick={() => setKinds([])}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm", kinds.length === 0 ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>
              All <span className="text-xs tabular-nums opacity-80">{queue.length}</span>
            </button>
            {KINDS.map((k) => (
              <button key={k} type="button" aria-pressed={kinds.includes(k)} onClick={() => setKinds(toggleIn(kinds, k))}
                className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-sm", kinds.includes(k) ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>
                {k} <span className="text-xs tabular-nums text-muted-foreground">{kindCount(k)}</span>
              </button>
            ))}
          </div>
          <ul className="max-h-[26rem] divide-y divide-divider overflow-y-auto">
            {shown.map((q) => (
              <li key={q.kind + q.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <span className="w-24 shrink-0"><Badge variant="status-neutral">{q.kind}</Badge></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{q.title}</span>
                  <span className="block truncate text-sm text-muted-foreground">{q.detail}</span>
                </span>
                <Waiting at={q.at} />
                <Button size="sm" variant="secondary" onClick={() => navigate(q.to)}>Review</Button>
              </li>
            ))}
            {shown.length === 0 && <li className="p-8 text-center text-sm text-muted-foreground">Nothing waiting. Good work.</li>}
          </ul>
        </div>
      </section>

      {/* Alerts from rules */}
      {alerts.length > 0 && (
        <section role="status" className="space-y-1 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Alerts from your rules</p>
          {alerts.map((x) => <p key={x.text} className="pl-6"><Link to={x.to} className="underline-offset-2 hover:underline">{x.text}</Link></p>)}
        </section>
      )}

      <Row title="Queues">
        <KpiCard label="Companies to verify" value={n.companies} hint={`${a.companies.filter((c) => c.status === "Pending" && isLate(c.submittedAt)).length} over 48 hours`} accent={n.companies > 0} onClick={() => navigate("/admin/verification")} />
        <KpiCard label="Reports" value={n.reports} hint={`${a.reports.filter((r) => r.status === "Open" && isLate(r.at)).length} over 48 hours`} onClick={() => navigate("/admin/reports")} />
        <KpiCard label="Requests" value={n.requests} hint="Status changes and skill unlocks" onClick={() => navigate("/admin/requests")} />
        <KpiCard label="Feedback to review" value={n.feedback} hint={`${a.feedback.filter((f) => f.status === "Flagged").length} flagged by rules`} onClick={() => navigate("/admin/feedback-moderation?tab=Flagged")} />
      </Row>
      <Row title="People">
        {platform ? <>
          <KpiCard label="Students" value={platform.students} hint={`${platform.newStudents} new this week`} onClick={() => navigate("/admin/users")} />
          <KpiCard label="Companies" value={platform.verifiedCompanies} hint={`${platform.activeCompanies} active`} onClick={() => navigate("/admin/users?tab=companies")} />
          <KpiCard label="In training" value={platform.activeTrainings} onClick={() => navigate("/admin/users?chip=In+training")} />
          <KpiCard label="Suspended" value={platform.suspended} onClick={() => navigate("/admin/users?chip=Suspended")} />
        </> : <>
        <KpiCard label="Students" value={a.students.length} hint={`${a.students.filter((s) => s.joinedAt >= weekAgo).length} new this week`} onClick={() => navigate("/admin/users")} />
        <KpiCard label="Companies" value={a.companyUsers.length} hint={`${a.companyUsers.filter((c) => c.status === "Active").length} active`} onClick={() => navigate("/admin/users?tab=companies")} />
        <KpiCard label="In training" value={a.students.filter((s) => s.status === "In training").length} onClick={() => navigate("/admin/users?chip=In+training")} />
        <KpiCard label="Suspended" value={a.students.filter((s) => s.status === "Suspended").length + a.companyUsers.filter((c) => c.status === "Suspended").length} onClick={() => navigate("/admin/users?chip=Suspended")} />
        </>}
      </Row>
      <Row title="Matching">
        <KpiCard label="Applications this week" value={platform ? platform.applicationsWeek : 312} hint="All companies" />
        <KpiCard label="Interviews this week" value={platform ? platform.interviewsWeek : 58} hint={platform ? "Past 7 days and next 7" : undefined} />
        <KpiCard label="Open credibility flags" value={n.credibility} onClick={() => navigate("/admin/credibility")} />
        <KpiCard label="Finished the assessment" value={platform ? (platform.assessment?.started ? `${Math.round((platform.assessment!.finished / platform.assessment?.started) * 100)}%` : "—") : `${Math.round((ASSESSMENT.finished / ASSESSMENT.started) * 100)}%`} hint="Of students who started" onClick={() => navigate("/admin/algorithm?tab=assessment")} />
      </Row>

      {/* Health strip: two numbers only */}
      <section aria-label="Platform health" className="grid gap-3 sm:grid-cols-2">
        {[["ru11", "Students waiting with no reply", "over 7 days"], ["ru12", "Interviews with no decision", "over 5 days"]].map(([id, label]) => {
          const r = rule(id);
          const n = platform?.health ? (id === "ru11" ? platform.health.noReply : platform.health.noDecision) : r.matched;
          return (
            <Link key={id} to="/admin/rules" className="flex items-center justify-between gap-3 rounded-lg border border-card-border bg-card p-4 shadow-soft hover:border-secondary-border-hover">
              <span><span className="block font-medium">{label}</span><span className="text-sm text-muted-foreground">Over {r.value} {r.unit}</span></span>
              <span className={cn("text-3xl font-bold tabular-nums", n > 0 && "text-danger")}>{n}</span>
            </Link>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Funnel */}
        <section aria-labelledby="funnel-title" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <h2 id="funnel-title" className="font-semibold">Students who signed up in {platform?.health ? new Date().toLocaleString("en-US", { month: "long" }) : "May"}</h2>
          <p className="mb-4 text-sm text-muted-foreground">Where this month's students are now.</p>
          <ol className="space-y-3">
            {(platform?.health?.funnel ?? funnel).map((f, i, all) => (
              <li key={f.label}>
                <div className="flex justify-between text-sm"><span className="font-medium">{f.label}</span><span className="tabular-nums">{f.n}{i > 0 && <span className="ml-2 text-muted-foreground">{all[i - 1].n ? Math.round((f.n / all[i - 1].n) * 100) : 0}% of previous</span>}</span></div>
                <div className="mt-1 h-2.5 rounded-full bg-muted"><div className="h-full rounded-full bg-signal" style={{ width: `${all[0].n ? (f.n / all[0].n) * 100 : 0}%` }} /></div>
              </li>
            ))}
          </ol>
        </section>
        {/* Recent activity */}
        <section aria-labelledby="activity-title" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 id="activity-title" className="font-semibold">Recent activity</h2>
            <Link to="/admin/logs" className="text-sm underline underline-offset-4">Audit logs</Link>
          </div>
          <ul className="space-y-3">
            {a.logs.slice(0, 6).map((l) => (
              <li key={l.id} className="text-sm">
                <span className="font-medium">{l.actor}</span> {l.action.charAt(0).toLowerCase() + l.action.slice(1)} <span className="font-medium">{l.target !== "—" ? l.target : ""}</span>
                <span className="block text-xs text-muted-foreground">{fmtDateTime(l.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
