import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Clock, EyeOff, Flag, GraduationCap, Pencil, Star } from "lucide-react";
import { toast } from "sonner";
import { PageTabs } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { DecisionDialog } from "../../components/company/DecisionDialog";
import { TrainingReviewDialog, type TrainingReview } from "../../components/company/TrainingReviewDialog";
import { roleTitle } from "../../components/company/HiringActions";
import { COMPANY_ID, COMPANY_NAME, COMPANY_ROLES, candidateById, needsDecision, useHiring, waitingDays, type Entry } from "../../data/hiring";
import { companyStats, reportFeedbackToAdmin, submitTrainingReview, useAdmin } from "../../data/admin";
import { useLimit } from "../../data/config";
import { MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";
import { apiEnabled } from "../../api/client";
import { REPORT_CATEGORIES, loadReviews, replyToReview, reportReview, sendTrainingReview } from "../../api/companyData";

// Company feedback (plan V2 admin 4): feedback only after an interview that took place.
//  - To write: interview decisions waiting, and training reviews due.
//  - From students: students' reviews of the company, with Report to Admin.
//  - Given: decisions and training reviews you sent; editable for a short time.
// What a company writes about a student is seen by that student only.

type Tab = "write" | "students" | "given";
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
const TRAINING_ENDED: Record<string, string> = { e12: "2026-05-10" }; // demo: training end dates
const REVIEWS = [
  { id: "rv1", author: "Alex Chen", authorId: "s1", anonymous: false, rating: 4, text: "Clear interview process and kind interviewers. The take-home was short and fair.", date: "2026-05-14", basedOn: "Interview on 12 May", status: "Published" },
  { id: "rv2", author: "Anonymous student", authorId: "s6", anonymous: true, rating: 2, text: "The role description said React but the interview was mostly about Java. I wasted my preparation.", date: "2026-05-08", basedOn: "Interview on 2 May", status: "Published" },
  { id: "rv3", author: "Rania Ziad", authorId: "s8", anonymous: false, rating: 5, text: "Great mentoring during training. I learned how a real release works.", date: "2026-04-20", basedOn: "Training ended 15 Apr", status: "Published" },
];
type Review = (typeof REVIEWS)[number] & { reply?: string | null };
const fmt = (iso: string) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const Stars = ({ n }: { n: number }) => <span className="inline-flex" aria-label={`${n} of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} className={cn("size-4", i <= n ? "fill-rating text-rating" : "text-divider")} aria-hidden="true" />)}</span>;

export function FeedbackCenter() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "write";
  const { entries } = useHiring();
  const a = useAdmin();
  const reviewDays = useLimit("training.review_days"), editHours = useLimit("feedback.edit_hours");
  const [deciding, setDeciding] = useState<Entry | null>(null);
  const [reviewing, setReviewing] = useState<Entry | null>(null);
  const [given, setGiven] = useState<{ id: string; student: string; role: string; review: TrainingReview; at: string }[]>(() => { try { return JSON.parse(localStorage.getItem("matchline-company-training-reviews") ?? "[]"); } catch { return []; } });
  const [reporting, setReporting] = useState<Review | null>(null), [reportText, setReportText] = useState(""), [category, setCategory] = useState("");
  // API mode: real reviews of the company, with a public reply.
  const [reviews, setReviews] = useState<Review[]>(apiEnabled ? [] : REVIEWS);
  const [replying, setReplying] = useState<string | null>(null), [replyText, setReplyText] = useState("");
  const refreshReviews = () => loadReviews().then((x) => setReviews(x.reviews.map((r) => ({ id: r.id, author: r.author ?? "Anonymous student", authorId: "", anonymous: !r.author, rating: r.rating, text: r.text,
    date: r.at.slice(0, 10), basedOn: r.basedOn, status: "Published", reply: r.reply })))).catch(() => undefined);
  useEffect(() => { if (apiEnabled) void refreshReviews(); }, []);
  const endedOn = (e: Entry) => e.trainingEndedAt ?? TRAINING_ENDED[e.id];

  const mine = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId));
  const decisions = mine.filter(needsDecision);
  const trainingsDue = mine.filter((e) => e.stage === "In Training" && endedOn(e) && !e.trainingReviewed && !given.some((g) => g.id === e.id));
  const decided = mine.filter((e) => e.decision);
  const st = companyStats(a, COMPANY_ID);
  const avg = reviews.length ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1) : "–";

  return (
    <div className="space-y-6">
      <PageTabs label="Feedback sections" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[{ id: "write", label: "To write", count: decisions.length + trainingsDue.length }, { id: "students", label: "From students", count: reviews.length }, { id: "given", label: "Given", count: decided.length + given.length }]} />
      <p className="text-center text-sm text-muted-foreground">Feedback exists only after an interview took place. What you write about a student is seen by that student only.</p>

      {tab === "write" && (
        <div className="space-y-6">
          <section className="space-y-3"><h2 className="text-lg font-semibold">Interview decisions</h2>
            {decisions.map((e) => { const c = candidateById(e.candidateId); const w = waitingDays(e); return (
              <article key={e.id} className={cn(card, "flex flex-wrap items-center gap-4")}>
                <InitialsAvatar name={c.name} size="sm" className="size-10" />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{c.name}</span><span className="text-sm text-muted-foreground">{roleTitle(e.opportunityId)} · interview done</span></span>
                <span className={cn("inline-flex items-center gap-1 text-sm", w >= 3 ? "font-medium text-danger" : "text-muted-foreground")}><Clock className="size-4" />Waiting {w} day{w === 1 ? "" : "s"}</span>
                <Button onClick={() => setDeciding(e)}>Decide</Button>
              </article>); })}
            {decisions.length === 0 && <p className={cn(card, "text-center text-sm text-muted-foreground")}>No decisions waiting.</p>}
          </section>
          <section className="space-y-3"><h2 className="text-lg font-semibold">Training reviews</h2>
            {trainingsDue.map((e) => { const c = candidateById(e.candidateId); const left = reviewDays - daysBetween(endedOn(e), MOCK_TODAY); return (
              <article key={e.id} className={cn(card, "flex flex-wrap items-center gap-4")}>
                <GraduationCap className="size-6 text-muted-foreground" />
                <span className="min-w-0 flex-1"><span className="block font-semibold">{c.name}</span><span className="text-sm text-muted-foreground">{roleTitle(e.opportunityId)} · training ended {fmt(endedOn(e))}</span></span>
                <span className={cn("text-sm", left <= 3 ? "font-medium text-danger" : "text-muted-foreground")}>{left > 0 ? `${left} days left` : "Late"}</span>
                <Button onClick={() => setReviewing(e)}>Review training</Button>
              </article>); })}
            {trainingsDue.length === 0 && <p className={cn(card, "text-center text-sm text-muted-foreground")}>No training reviews due.</p>}
          </section>
        </div>
      )}

      {tab === "students" && (
        <div className="space-y-4">
          <section className={cn(card, "grid gap-4 sm:grid-cols-4")} aria-label="Training track record">
            {[["Students' rating", `${avg} / 5`], ["Trainings finished", String(st.trainings.length)], ["Average performance you gave", st.avgPerformance === null ? "–" : `${st.avgPerformance.toFixed(1)} / 5`], ["Reviews on time", st.onTime === null ? "–" : `${st.onTime}%`]].map(([k, v]) => (
              <div key={k}><p className="text-sm text-muted-foreground">{k}</p><p className="text-2xl font-bold tabular-nums">{v}</p></div>))}
          </section>
          <p className="text-sm text-muted-foreground">Students see this track record on your company page.</p>
          {reviews.length === 0 && <p className={cn(card, "text-center text-sm text-muted-foreground")}>No reviews from students yet.</p>}
          {reviews.map((r) => (
            <article key={r.id} className={cn(card, "space-y-2")}>
              <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">{r.author}</span>{r.anonymous && <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" />Name hidden from you</span>}<Stars n={r.rating} /><span className="ml-auto text-sm text-muted-foreground">{r.basedOn} · {fmt(r.date)}</span></div>
              <p className="text-sm">{r.text}</p>
              {r.reply && <p className="rounded-md bg-muted px-3 py-2 text-sm"><span className="font-medium">Your reply: </span>{r.reply}</p>}
              {replying === r.id ? (
                <div className="space-y-2"><textarea value={replyText} onChange={(e) => setReplyText(e.target.value)} rows={2} maxLength={1000} aria-label="Your public reply" placeholder="A short, calm public reply. Students see it under the review." className="w-full rounded-md border border-input bg-card p-2.5 text-sm" />
                  <div className="flex gap-2"><Button size="sm" disabled={replyText.trim().length < 10} onClick={async () => { try { await replyToReview(r.id, replyText.trim()); setReplying(null); toast.success("Reply published."); void refreshReviews(); } catch (e) { toast.error((e as Error).message); } }}>Publish reply</Button><Button size="sm" variant="quiet" onClick={() => setReplying(null)}>Cancel</Button></div></div>
              ) : <div className="flex flex-wrap gap-2">
                {apiEnabled && <Button size="sm" variant="secondary" onClick={() => { setReplying(r.id); setReplyText(r.reply ?? ""); }}>{r.reply ? "Edit reply" : "Reply publicly"}</Button>}
                <Button size="sm" variant="quiet" onClick={() => { setReporting(r); setReportText(""); setCategory(""); }}><Flag className="size-4" />Report to Admin</Button></div>}
            </article>
          ))}
        </div>
      )}

      {tab === "given" && (
        <ul className="space-y-3">
          {decided.map((e) => { const c = candidateById(e.candidateId); const d = e.decision!; return (
            <li key={e.id} className={cn(card, "space-y-2")}>
              <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">{c.name}</span><span className="text-sm text-muted-foreground">{roleTitle(e.opportunityId)} · decision {fmt(d.date)}</span>
                <Badge variant={d.decision === "offer" ? "status-positive" : "status-neutral"}>{d.decision === "offer" ? "Offer" : "Not selected"}</Badge></div>
              <p className="text-sm text-muted-foreground">{d.skills.map((k) => `${k.name}: ${k.verdict === "weaker" ? `weaker (gap ${k.gap})` : k.verdict.replace("-", " ")}`).join(" · ")}</p>
              {d.feedback && <p className="text-sm">{d.feedback}</p>}
              <p className="text-xs text-muted-foreground">{daysBetween(d.date, MOCK_TODAY) * 24 < editHours ? <><Pencil className="mr-1 inline size-3.5" />You can correct this for {editHours} hours.</> : "Editing closed."}</p>
            </li>); })}
          {given.map((g) => (
            <li key={g.id} className={cn(card, "space-y-1")}>
              <div className="flex flex-wrap items-center gap-3"><span className="font-semibold">{g.student}</span><span className="text-sm text-muted-foreground">{g.role} · training review</span><Badge variant="status-positive">{g.review.completion}</Badge><Stars n={g.review.performance} /></div>
              <p className="text-sm">{g.review.feedback}</p>
            </li>))}
          {decided.length + given.length === 0 && <li className={cn(card, "text-center text-sm text-muted-foreground")}>Nothing sent yet.</li>}
        </ul>
      )}

      {deciding && <DecisionDialog entry={deciding} open onOpenChange={(o) => !o && setDeciding(null)} />}
      {reviewing && <TrainingReviewDialog open student={candidateById(reviewing.candidateId).name} role={roleTitle(reviewing.opportunityId)} onOpenChange={(o) => !o && setReviewing(null)}
        onSave={(r) => {
          if (apiEnabled) { sendTrainingReview(reviewing.id, r).then((x) => toast.success(x.onTime ? "Training review sent." : "Training review sent. It was late, which shows on your company page.")).catch((e) => toast.error((e as Error).message)); return; }
          const c = candidateById(reviewing.candidateId); const left = reviewDays - daysBetween(endedOn(reviewing), MOCK_TODAY);
          const next = [{ id: reviewing.id, student: c.name, role: roleTitle(reviewing.opportunityId), review: r, at: MOCK_TODAY }, ...given];
          setGiven(next); try { localStorage.setItem("matchline-company-training-reviews", JSON.stringify(next)); } catch { /* storage blocked */ }
          submitTrainingReview(COMPANY_ID, c.name, reviewing.candidateId, roleTitle(reviewing.opportunityId), r.completion, r.performance, r.wouldHire, left > 0);
        }} />}
      <CenterDialog open={!!reporting} onOpenChange={(o) => !o && setReporting(null)} title="Report this review"
        footer={<><Button variant="quiet" onClick={() => setReporting(null)}>Cancel</Button><Button variant="danger" disabled={reportText.trim().length < 20 || (apiEnabled && !category)} onClick={() => { if (apiEnabled) { reportReview(reporting!.id, category, reportText.trim()).then(() => toast.success("Sent to the Matchline team.")).catch((e) => toast.error((e as Error).message)); setReporting(null); return; } reportFeedbackToAdmin(COMPANY_ID, COMPANY_NAME, reporting!.author, reporting!.authorId, reporting!.text, reportText.trim()); setReporting(null); toast.success("Sent to the Matchline team. They'll keep, edit or hide it and tell you."); }}>Send to admin</Button></>}>
        {reporting && <div className="space-y-3">{apiEnabled && <><p className="text-sm text-muted-foreground">Reports are for serious problems only. To disagree with a review, reply publicly instead.</p>
          <select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="What kind of problem" className="h-10 w-full rounded-md border border-input bg-card px-2 text-sm"><option value="">Choose the problem…</option>{REPORT_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></>}<blockquote className="border-l-4 border-divider pl-3 text-sm italic">{reporting.text}</blockquote>
          <textarea value={reportText} onChange={(e) => setReportText(e.target.value)} rows={3} aria-label="Why it breaks the rules" placeholder="What's wrong with it? (false claims, personal details, abuse) At least 20 characters." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></div>}
      </CenterDialog>
    </div>
  );
}
