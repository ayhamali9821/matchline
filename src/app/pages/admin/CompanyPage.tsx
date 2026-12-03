import React, { useState } from "react";
import { Link, useParams } from "react-router";
import { ArrowLeft, Lightbulb } from "lucide-react";
import { PageTabs } from "../../components/ui/PageToolbar";
import { KpiCard } from "../../components/ui/KpiCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { AdminTable, DecisionDialog, Facts, PanelSection, Timeline, fmtDate, useCan, useParam } from "../../components/admin/AdminKit";
import { addNote, closeLate, companyStats, setCompanyWeight, suspendUser, reactivateUser, useAdmin, warnUser, type InterviewRating } from "../../data/admin";
import { getLimit, useLimit } from "../../data/config";
import { cn } from "../../utils/cn";

// Full company page (plan V2 admin 3). The admin sees every interview rating the company gave and
// every training outcome side by side, and sets the company's weight and interview difficulty.
// Weight decides how much the company's ratings move students' levels; the backend applies it.

type Tab = "overview" | "ratings" | "training" | "weight" | "activity";
const DIFFICULTY = ["Easy", "Fair", "Normal", "Hard", "Very hard"];
const strengthVariant = (s: string) => s === "Very strong" || s === "Strong" ? "status-positive" : s === "Average" ? "status-neutral" : "status-waiting";

function verdictText(k: InterviewRating["skills"][number]) {
  return k.verdict === "Weaker" ? `${k.skill}: weaker (gap ${k.gap})` : `${k.skill}: ${k.verdict.toLowerCase()}`;
}

export function AdminCompanyPage() {
  const { id = "" } = useParams();
  const a = useAdmin();
  const { can } = useCan();
  const [tab, setTab] = useParam("tab", "overview");
  const newWeight = useLimit("company.new_weight");
  const c = a.companyUsers.find((x) => x.id === id);
  const [weight, setWeight] = useState<number>(c?.weight ?? newWeight);
  const [difficulty, setDifficulty] = useState<number>(c?.difficulty ?? 3);
  const [dialog, setDialog] = useState<"weight" | "warn" | "suspend" | "reactivate" | null>(null);
  const [note, setNote] = useState("");
  const [remind, setRemind] = useState<string | null>(null);

  if (!c) return <div className="space-y-4"><p>Company not found.</p><Link to="/admin/users?tab=companies" className="underline">Back to companies</Link></div>;
  const st = companyStats(a, c.id);
  const current = c.weight ?? newWeight;
  const changed = weight !== current || difficulty !== (c.difficulty ?? 3);
  // Illustrative only: the backend owns the real drop formula.
  const exampleDrop = (gap: number, w: number) => Math.max(0, Math.round(gap * 0.67 * w * 10) / 10);
  const cases = [
    ...a.reports.filter((r) => r.status === "Open" && (r.againstId === c.id || r.fromId === c.id)).map((r) => ({ label: `Report · ${r.sub}`, to: `/admin/reports?tab=${encodeURIComponent(r.kind)}&r=${r.id}` })),
    ...a.flags.filter((f) => f.status === "Open" && f.subjectId === c.id).map((f) => ({ label: `Credibility · ${f.signal}`, to: `/admin/credibility?f=${f.id}` })),
    ...a.feedback.filter((f) => (f.status === "Flagged" || f.status === "Pending") && (f.authorId === c.id || f.subjectId === c.id)).map((f) => ({ label: `Feedback · ${f.author} → ${f.subject}`, to: `/admin/feedback-moderation?f=${f.id}` })),
  ];
  const notes = a.notes.filter((n) => n.userId === c.id);
  // Training record joined with the interview verdict for the same student
  const joined = st.trainings.map((t) => ({ ...t, rating: st.ratings.find((r) => r.studentId === t.studentId && r.decision === "Offer") }));

  return (
    <div className="space-y-6">
      <Link to="/admin/users?tab=companies" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />Companies</Link>
      <header className="flex flex-wrap items-center gap-4 rounded-lg border border-card-border bg-card p-5 shadow-soft">
        <InitialsAvatar name={c.name} kind="company" className="size-14" />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold">{c.name}</h2>
          <p className="text-sm text-muted-foreground">{[c.industry, c.city, c.verifiedAt && `verified ${fmtDate(c.verifiedAt)}`].filter(Boolean).join(" · ")}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Badge variant={c.status === "Suspended" ? "status-negative" : "status-positive"}>{c.status}</Badge><Badge variant={strengthVariant(st.strength)}>{st.strength}</Badge></div>
        </div>
        {can("users") && <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setDialog("warn")}>Warn</Button>
          {c.status === "Suspended" ? <Button onClick={() => setDialog("reactivate")}>Reactivate</Button> : <Button variant="danger" onClick={() => setDialog("suspend")}>Suspend</Button>}
        </div>}
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Company weight" value={current.toFixed(2)} hint={c.weight === undefined ? "Starting weight for new companies" : "Set by an admin"} onClick={() => setTab("weight")} accent={st.enoughData && c.weight === undefined} />
        <KpiCard label="Interview difficulty" value={DIFFICULTY[(c.difficulty ?? 3) - 1]} hint={`Suggested: ${DIFFICULTY[st.suggested - 1]}`} onClick={() => setTab("weight")} />
        <KpiCard label="Interview accuracy" value={st.accuracy === null ? "–" : `${st.accuracy}%`} hint="Hires who did well in training" onClick={() => setTab("training")} />
        <KpiCard label="Skills it lowers" value={`${st.loweredPct}%`} hint={`Of ${st.rated} skills rated`} onClick={() => setTab("ratings")} />
      </div>

      {a.late.filter((l) => l.companyId === c.id && l.status === "Open").map((l) => (
        <div key={l.id} role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
          <span><b>{l.kind} is late:</b> {l.student}, due {fmtDate(l.due)}.</span>
          {can("users") && <Button size="sm" variant="secondary" onClick={() => setRemind(l.id)}>Send reminder</Button>}
        </div>
      ))}

      <PageTabs label="Company sections" value={tab as Tab} onChange={setTab}
        tabs={[{ id: "overview", label: "Overview" }, { id: "ratings", label: "Interview ratings", count: st.ratings.length }, { id: "training", label: "Training record", count: st.trainings.length }, { id: "weight", label: "Weight & difficulty" }, { id: "activity", label: "Activity" }]} />

      {tab === "overview" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <PanelSection title="Company"><Facts items={[["Email", c.email], ["City", c.city], ["Sector", c.industry || "Not set"], ["Open roles", c.openRoles], ["Joined", fmtDate(c.joinedAt)], ["Last sign-in", fmtDate(c.lastSignIn)]]} /></PanelSection>
          </section>
          <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <PanelSection title="Track record"><Facts items={[["Interviews rated", st.ratings.length], ["Offers", st.offers], ["Trainings finished", st.trainings.length], ["Average training performance", st.avgPerformance === null ? "–" : `${st.avgPerformance.toFixed(1)} / 5`], ["Reviews on time", st.onTime === null ? "–" : `${st.onTime}%`], ["Students' rating", `${c.rating.toFixed(1)} / 5`]]} /></PanelSection>
          </section>
          <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft lg:col-span-2">
            <PanelSection title={`Open cases (${cases.length})`}>
              {cases.length ? <ul className="space-y-1.5">{cases.map((x) => <li key={x.to}><Link to={x.to} className="text-sm underline underline-offset-2">{x.label}</Link></li>)}</ul> : <p className="text-sm text-muted-foreground">No open cases.</p>}
            </PanelSection>
          </section>
        </div>
      )}

      {tab === "ratings" && (
        <AdminTable label="Interview ratings" rows={[...st.ratings].sort((x, y) => y.at.localeCompare(x.at))} empty="No rated interviews yet." columns={[
          { key: "s", label: "Student", render: (r) => <Link to={`/admin/users?u=${r.studentId}`} className="font-semibold underline-offset-2 hover:underline" onClick={(e) => e.stopPropagation()}>{r.student}</Link> },
          { key: "r", label: "Role · date", render: (r) => <span className="text-muted-foreground">{r.role} · {fmtDate(r.at)}</span> },
          { key: "d", label: "Decision", render: (r) => <span><Badge variant={r.decision === "Offer" ? "status-positive" : "status-neutral"}>{r.decision}</Badge>{r.reason && <span className="ml-2 text-xs text-muted-foreground">{r.reason}</span>}</span> },
          { key: "k", label: "Skills", render: (r) => <span className="flex flex-wrap gap-1">{r.skills.map((k) => <span key={k.skill} className={cn("rounded-sm px-1.5 py-0.5 text-xs", k.verdict === "Weaker" ? "bg-status-waiting-bg text-status-waiting" : k.verdict === "Stronger" ? "bg-status-positive-bg text-status-positive" : "bg-muted")}>{verdictText(k)}</span>)}</span> },
        ]} />
      )}

      {tab === "training" && <>
        <p className="text-center text-sm text-muted-foreground">The company's interview verdict next to how the same student did in training. Accuracy comes from this table.</p>
        <AdminTable label="Training record" rows={joined} empty="No finished trainings yet." columns={[
          { key: "s", label: "Student", render: (t) => <span className="font-semibold">{t.student}<span className="block text-xs font-normal text-muted-foreground">{t.role}</span></span> },
          { key: "i", label: "In the interview", render: (t) => t.rating ? <span className="text-sm">{t.rating.skills.map(verdictText).join(" · ")}</span> : <span className="text-muted-foreground">–</span> },
          { key: "t", label: "In training", render: (t) => <span><Badge variant={t.completion === "Completed" ? "status-positive" : "status-waiting"}>{t.completion}</Badge><span className="ml-2 tabular-nums">{t.performance}/5</span><span className="ml-2 text-xs text-muted-foreground">Would hire: {t.wouldHire}</span></span> },
          { key: "o", label: "Review", render: (t) => t.reviewedOnTime ? <span className="text-sm text-muted-foreground">On time</span> : <span className="text-sm font-medium text-danger">Late</span> },
        ]} />
      </>}

      {tab === "weight" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <section className="space-y-6 rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <div>
              <h3 className="font-semibold">Interview difficulty</h3>
              <p className="mb-3 text-sm text-muted-foreground">How hard this company's interviews are. A hard company that rates a student weak should not hurt the profile much.</p>
              <div role="radiogroup" aria-label="Interview difficulty" className="flex flex-wrap gap-2">
                {DIFFICULTY.map((d, i) => <button key={d} type="button" role="radio" aria-checked={difficulty === i + 1} disabled={!can("users")} onClick={() => setDifficulty(i + 1)}
                  className={cn("rounded-full px-3.5 py-1.5 text-sm", difficulty === i + 1 ? "bg-primary font-medium text-primary-foreground" : "bg-muted hover:bg-quiet-hover")}>{i + 1} · {d}</button>)}
              </div>
              <p className="mt-3 flex items-start gap-2 rounded-md bg-signal-tint p-3 text-sm text-signal"><Lightbulb className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Suggested: {st.suggested} · {DIFFICULTY[st.suggested - 1]}. {st.suggestedWhy}</p>
            </div>
            <div>
              <h3 className="font-semibold">Company weight</h3>
              <p className="mb-3 text-sm text-muted-foreground">How much this company's ratings move students' levels. 1.00 is full weight.</p>
              <div className="flex items-center gap-4">
                <input type="range" min={0.25} max={1.5} step={0.05} value={weight} disabled={!can("users")} onChange={(e) => setWeight(Number(e.target.value))} aria-label="Company weight" className="flex-1 accent-[var(--signal)]" />
                <span className="w-14 text-right text-2xl font-bold tabular-nums">{weight.toFixed(2)}</span>
              </div>
              <div className="mt-1 flex justify-between text-xs text-muted-foreground"><span>0.25 · little effect</span><span>1.00 · full</span><span>1.50 · strong</span></div>
              <p className="mt-4 rounded-md bg-muted p-3 text-sm">Example: with weight <b>{weight.toFixed(2)}</b>, a gap of 3 on React lowers the student by about <b>{exampleDrop(3, weight)}</b> level{exampleDrop(3, weight) === 1 ? "" : "s"}, instead of about {exampleDrop(3, 1)} at full weight. <span className="text-muted-foreground">The backend sets the exact amount.</span></p>
            </div>
            {can("users") && <Button disabled={!changed} onClick={() => setDialog("weight")}>Save weight and difficulty</Button>}
          </section>
          <section className="space-y-4 rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <h3 className="font-semibold">What the numbers say</h3>
            <Facts items={[["Skills it lowers", `${st.loweredPct}% of ${st.rated}`], ["Interview accuracy", st.accuracy === null ? "Not enough trainings" : `${st.accuracy}%`], ["Hires in training", st.avgPerformance === null ? "–" : `${st.avgPerformance.toFixed(1)} / 5`], ["Rated interviews", `${st.ratings.length}`]]} />
            {!st.enoughData && <p className="text-sm text-muted-foreground">Fewer than {getLimit("company.weight_review_after_interviews")} rated interviews. New companies start at {newWeight.toFixed(2)} until there is enough data.</p>}
            {st.enoughData && c.weight === undefined && <p className="rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting">Enough data to review this company's weight.</p>}
          </section>
        </div>
      )}

      {tab === "activity" && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <PanelSection title="History"><Timeline items={[...c.history].reverse().map((h) => ({ at: fmtDate(h.at), text: h.text, down: /Suspend|Warn/.test(h.text) }))} /></PanelSection>
            <Link to={`/admin/logs`} className="mt-3 inline-block text-sm underline underline-offset-2">Audit logs</Link>
          </section>
          <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
            <PanelSection title="Internal notes (admins only)">
              <ul className="mb-3 space-y-2">{notes.map((n) => <li key={n.id} className="rounded-md bg-muted p-3 text-sm">{n.text}<span className="mt-1 block text-xs text-muted-foreground">{n.by} · {fmtDate(n.at)}</span></li>)}</ul>
              <div className="flex gap-2">
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" aria-label="Add a note" className="h-10 min-w-0 flex-1 rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal" />
                <Button variant="secondary" disabled={!note.trim()} onClick={() => { addNote(c.id, note.trim()); setNote(""); }}>Add</Button>
              </div>
            </PanelSection>
          </section>
        </div>
      )}

      <DecisionDialog open={!!remind} onOpenChange={(o) => !o && setRemind(null)} title="Remind the company" options={[{ key: "r", label: "Send reminder" }]}
        presets={["Please submit it within 2 days. Late reviews lower your Reviews on time."]} onConfirm={(_, r) => remind && closeLate(remind, r)} />
      <DecisionDialog open={dialog === "weight"} onOpenChange={(o) => !o && setDialog(null)} title={`Weight ${weight.toFixed(2)} · ${DIFFICULTY[difficulty - 1]}`}
        options={[{ key: "w", label: "Save" }]} presets={[st.suggestedWhy]} onConfirm={(_, r) => setCompanyWeight(c.id, weight, difficulty, r)} />
      <DecisionDialog open={dialog === "warn"} onOpenChange={(o) => !o && setDialog(null)} title={`Warn ${c.name}`} options={[{ key: "w", label: "Send warning" }]}
        presets={["Interview decisions are late.", "Training reviews are late.", "Ratings look harsher than the results support."]} onConfirm={(_, r) => warnUser(c.id, c.name, r)} />
      <DecisionDialog open={dialog === "suspend"} onOpenChange={(o) => !o && setDialog(null)} title={`Suspend ${c.name}`} options={[{ key: "s", label: "Suspend for 30 days", tone: "danger" }]} onConfirm={(_, r) => suspendUser(c.id, "Company", "30 days", r)} />
      <DecisionDialog open={dialog === "reactivate"} onOpenChange={(o) => !o && setDialog(null)} title={`Reactivate ${c.name}`} options={[{ key: "r", label: "Reactivate" }]} onConfirm={(_, r) => reactivateUser(c.id, "Company", r)} />
    </div>
  );
}
