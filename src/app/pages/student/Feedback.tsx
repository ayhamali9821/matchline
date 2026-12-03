import React, { useState } from "react";
import { api, apiEnabled } from "../../api/client";
import { Link, useSearchParams } from "react-router";
import { Clock, EyeOff, MessageSquareWarning, Pencil, Star } from "lucide-react";
import { toast } from "sonner";
import { PageTabs } from "../../components/ui/PageToolbar";
import { CenterDialog } from "../../components/ui/SidePanel";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { markFeedbackSeen } from "../../data/feedbackDue";
import { useLimit } from "../../data/config";
import { useProfile, setProfile, type InterviewRecord } from "../../data/studentProfile";
import { submitCompanyReview, submitReviewRequest } from "../../data/admin";
import { MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";

// Student feedback (plan V2 admin 4): feedback only after an interview that took place.
//  - To write: interviews you haven't reviewed yet, with the time left.
//  - Received: companies' decisions and training reviews (only you see them), with Request a review.
//  - Given: your reviews of companies, their status, editable for a short time.

type Tab = "write" | "received" | "given";
interface Given { id: string; company: string; role: string; interviewDate: string; rating: number; text: string; anonymous: boolean; at: string; status: "Waiting for review" | "Published" | "Hidden"; hiddenReason?: string | null }
type ApiDue = { applicationId: string; company: { id: string; name: string }; opportunity: string; basedOn: string; daysLeft: number };
type ApiReview = { id: string; applicationId: string; rating: number; text: string; anonymous: boolean; status: string; hiddenReason: string | null; createdAt: string };
// Demo only: in API mode training reviews arrive with the interview records.
const TRAINING_REVIEWS = [{ id: "tr1", company: "BrightLabs", role: "Web Intern", ended: "2026-04-15", completion: "Completed", performance: 4, wouldHire: "Maybe", text: "Reliable and quick to learn. Ask more questions early when a task is unclear." }];
const TRAINING_REVIEWS_SHOWN = apiEnabled ? [] : TRAINING_REVIEWS;
const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft";
const fmt = (iso: string) => new Date(iso.slice(0, 10) + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function Stars({ value, onChange, size = "size-5" }: { value: number; onChange?: (v: number) => void; size?: string }) {
  return (
    <span className="inline-flex gap-0.5" role={onChange ? "radiogroup" : undefined} aria-label={onChange ? "Rating" : `${value} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => onChange
        ? <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} of 5`} onClick={() => onChange(n)}><Star className={cn(size, n <= value ? "fill-rating text-rating" : "text-divider")} /></button>
        : <Star key={n} className={cn(size, n <= value ? "fill-rating text-rating" : "text-divider")} aria-hidden="true" />)}
    </span>
  );
}

export function StudentFeedback() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "write";
  const p = useProfile();
  const windowDays = useLimit("feedback.window_days"), editHours = useLimit("feedback.edit_hours");
  const [given, setGiven] = useState<Given[]>(() => { try { return JSON.parse(localStorage.getItem("matchline-student-reviews") ?? "[]"); } catch { return []; } });
  const save = (g: Given[]) => { setGiven(g); try { localStorage.setItem("matchline-student-reviews", JSON.stringify(g)); } catch { /* storage blocked */ } };
  const [writing, setWriting] = useState<InterviewRecord | Given | null>(null);
  const [form, setForm] = useState({ rating: 0, text: "", anonymous: false });
  const [review, setReview] = useState<{ iv: InterviewRecord; skill: string; from: number; to: number } | null>(null);
  const [note, setNote] = useState("");

  const happened = p.interviews.filter((i) => i.result !== "Waiting");
  // Opening "Received" marks company feedback as read, so the tab can hide once nothing is left.
  React.useEffect(() => { if (tab === "received") markFeedbackSeen(happened.filter((i) => i.feedback).map((i) => i.id)); }, [tab, happened.length]);
  // API mode: what to review and what was given come from the backend (it checks and publishes).
  const [apiDue, setApiDue] = useState<ApiDue[]>([]);
  const loadApi = async () => {
    const [due, mine] = await Promise.all([api<ApiDue[]>("/students/me/reviews/due"), api<ApiReview[]>("/students/me/reviews")]);
    setApiDue(due);
    setGiven(mine.map((r) => ({ id: r.id, company: "", role: "", interviewDate: r.createdAt.slice(0, 10), rating: r.rating, text: r.text, anonymous: r.anonymous, at: r.createdAt, status: r.status === "published" ? "Published" : "Hidden", hiddenReason: r.hiddenReason })));
  };
  React.useEffect(() => { if (apiEnabled) void loadApi().catch(() => undefined); }, []);
  const toWriteDemo = happened.filter((i) => !i.rated && !given.some((g) => g.company === i.company && g.interviewDate === i.date))
    .map((i) => ({ i, left: windowDays - daysBetween(i.date, MOCK_TODAY) })).filter((x) => x.left > 0);
  const toWrite = apiEnabled
    ? apiDue.map((d) => ({ i: { id: d.applicationId, company: d.company.name, companyId: d.company.id, role: d.opportunity, date: new Date().toISOString().slice(0, 10), mode: "Online", result: "Offer", matchThen: 0, changes: [], questions: [] } as InterviewRecord, left: d.daysLeft }))
    : toWriteDemo;
  const editable = (g: Given) => (new Date(`${MOCK_TODAY}T12:00`).getTime() - new Date(g.at).getTime()) / 3_600_000 < editHours;
  const isGiven = (x: InterviewRecord | Given): x is Given => "anonymous" in x;

  const submit = async () => {
    if (!writing) return;
    if (apiEnabled) {
      try {
        const r = isGiven(writing)
          ? await api<ApiReview>(`/students/me/reviews/${writing.id}`, { method: "PATCH", body: { rating: form.rating, text: form.text.trim(), anonymous: form.anonymous } })
          : await api<ApiReview>("/students/me/reviews", { method: "POST", body: { applicationId: writing.id, rating: form.rating, text: form.text.trim(), anonymous: form.anonymous } });
        if (r.status === "hidden") toast(`Saved but not published: ${r.hiddenReason}`); else toast.success("Thanks. Your review is published.");
        await loadApi(); setWriting(null);
      } catch (e) { toast.error((e as Error).message); }
      return;
    }
    if (isGiven(writing)) { save(given.map((g) => (g.id === writing.id ? { ...g, ...form, status: "Waiting for review" } : g))); toast.success("Review updated"); }
    else {
      const g: Given = { id: `g-${Date.now()}`, company: writing.company, role: writing.role, interviewDate: writing.date, ...form, at: `${MOCK_TODAY}T12:00`, status: "Waiting for review" };
      save([g, ...given]);
      submitCompanyReview("s1", p.name, writing.companyId, writing.company, form.rating, form.text.trim(), fmt(writing.date), form.anonymous);
      setProfile({ interviews: p.interviews.map((i) => (i.id === writing.id ? { ...i, rated: true } : i)) });
      toast.success("Thanks. Your review goes live after a quick check.");
    }
    setWriting(null);
  };

  return (
    <div className="space-y-6">
      <PageTabs label="Feedback sections" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })}
        tabs={[{ id: "write", label: "To write", count: toWrite.length }, { id: "received", label: "Received", count: happened.filter((i) => i.feedback).length + TRAINING_REVIEWS_SHOWN.length }, { id: "given", label: "Given", count: given.length }]} />
      <p className="text-center text-sm text-muted-foreground">You can review a company only after an interview with it, within {windowDays} days.</p>

      {tab === "write" && (
        <ul className="space-y-3">
          {toWrite.map(({ i, left }) => (
            <li key={i.id} className={cn(card, "flex flex-wrap items-center gap-4")}>
              <InitialsAvatar name={i.company} kind="company" size="sm" className="size-10" />
              <span className="min-w-0 flex-1"><span className="block font-semibold">{i.company} · {i.role}</span><span className="text-sm text-muted-foreground">Interview on {fmt(i.date)} · {i.result}</span></span>
              <span className={cn("inline-flex items-center gap-1 text-sm", left <= 5 ? "font-medium text-status-waiting" : "text-muted-foreground")}><Clock className="size-4" />{left} days left</span>
              <Button onClick={() => { setWriting(i); setForm({ rating: 0, text: "", anonymous: false }); }}><Pencil className="size-4" />Write a review</Button>
            </li>
          ))}
          {toWrite.length === 0 && <li className={cn(card, "text-center text-sm text-muted-foreground")}>Nothing to review. After your next interview, it appears here.</li>}
        </ul>
      )}

      {tab === "received" && (
        <div className="space-y-3">
          <p className="text-center text-sm text-muted-foreground">Only you see what companies wrote. Other companies see only your verified skill levels.</p>
          {happened.filter((i) => i.feedback).map((i) => {
            const lowered = i.changes.filter((c) => c.to < c.from);
            return (
              <article key={i.id} className={cn(card, "space-y-3")}>
                <header className="flex flex-wrap items-center gap-3"><InitialsAvatar name={i.company} kind="company" size="sm" /><span className="min-w-0 flex-1"><span className="block font-semibold">{i.company} · {i.role}</span><span className="text-sm text-muted-foreground">Interview decision · {fmt(i.date)}</span></span>
                  <Badge variant={i.result === "Offer" ? "status-positive" : "status-neutral"}>{i.result}</Badge></header>
                <p className="rounded-md bg-muted p-3 text-sm">{i.feedback}</p>
                {i.changes.length > 0 && <p className="text-sm text-muted-foreground">Changes: {i.changes.map((c) => c.to === c.from ? `${c.skill} confirmed` : `${c.skill} ${c.from} → ${c.to}`).join(" · ")}</p>}
                {lowered.length > 0 && <Button size="sm" variant="secondary" onClick={() => { setReview({ iv: i, skill: lowered[0].skill, from: lowered[0].from, to: lowered[0].to }); setNote(""); }}><MessageSquareWarning className="size-4" />Request a review</Button>}
              </article>
            );
          })}
          {TRAINING_REVIEWS_SHOWN.map((r) => (
            <article key={r.id} className={cn(card, "space-y-3")}>
              <header className="flex flex-wrap items-center gap-3"><InitialsAvatar name={r.company} kind="company" size="sm" /><span className="min-w-0 flex-1"><span className="block font-semibold">{r.company} · {r.role}</span><span className="text-sm text-muted-foreground">Training review · ended {fmt(r.ended)}</span></span>
                <Badge variant="status-positive">{r.completion}</Badge></header>
              <p className="text-sm">Performance <b>{r.performance}/5</b> · Would hire: <b>{r.wouldHire}</b></p>
              <p className="rounded-md bg-muted p-3 text-sm">{r.text}</p>
            </article>
          ))}
        </div>
      )}

      {tab === "given" && (
        <ul className="space-y-3">
          {given.map((g) => (
            <li key={g.id} className={cn(card, "space-y-2")}>
              <div className="flex flex-wrap items-center gap-3"><span className="min-w-0 flex-1"><span className="block font-semibold">{g.company} · {g.role}</span><span className="text-sm text-muted-foreground">Based on the interview on {fmt(g.interviewDate)}</span></span>
                <Stars value={g.rating} size="size-4" /><Badge variant={g.status === "Published" ? "status-positive" : g.status === "Hidden" ? "status-neutral" : "status-waiting"}>{g.status}</Badge></div>
                {g.hiddenReason && <p className="text-sm text-status-waiting">{g.hiddenReason} Edit it to publish.</p>}
              <p className="text-sm">{g.text}</p>
              <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                {g.anonymous && <span className="inline-flex items-center gap-1"><EyeOff className="size-3.5" />Anonymous to the company</span>}
                {editable(g) ? <button type="button" onClick={() => { setWriting(g); setForm({ rating: g.rating, text: g.text, anonymous: g.anonymous }); }} className="underline underline-offset-2">Edit (open for {editHours} hours)</button> : <span>Editing closed</span>}
              </div>
            </li>
          ))}
          {given.length === 0 && <li className={cn(card, "text-center text-sm text-muted-foreground")}>You haven't reviewed a company yet.</li>}
        </ul>
      )}

      <CenterDialog open={!!writing} onOpenChange={(o) => !o && setWriting(null)} title={writing && `Review ${writing.company}`} width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setWriting(null)}>Cancel</Button><Button disabled={!form.rating || (form.rating <= 2 && form.text.trim().length < 20)} onClick={submit}>{writing && isGiven(writing) ? "Save changes" : "Send review"}</Button></>}>
        {writing && <div className="space-y-4">
          <p className="text-muted-foreground">About your interview on {fmt(isGiven(writing) ? writing.interviewDate : writing.date)} for {writing.role}.</p>
          <div><span className="mb-1 block font-medium">Overall</span><Stars value={form.rating} onChange={(v) => setForm({ ...form, rating: v })} size="size-7" /></div>
          <label className="block"><span className="mb-1 block font-medium">What should other students know?</span>
            <textarea value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} rows={4} placeholder="How the interview went, how you were treated, how clear the role was." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" />
            {form.rating > 0 && form.rating <= 2 && <span className="mt-1 block text-xs text-muted-foreground">Low ratings need a short explanation (20+ characters).</span>}</label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked })} className="mt-0.5 size-4 accent-[var(--signal)]" />
            <span>Hide my name from the company <span className="block text-xs text-muted-foreground">Matchline still knows it's you. Anonymous reviews appear once the company has 3 or more.</span></span></label>
          <p className="text-xs text-muted-foreground">No phone numbers, emails or staff names. You can edit for {editHours} hours. <Link to="/student/profile#interviews" className="underline">See the interview</Link></p>
        </div>}
      </CenterDialog>

      <CenterDialog open={!!review} onOpenChange={(o) => !o && setReview(null)} title="Request a review" width="max-w-lg"
        footer={<><Button variant="quiet" onClick={() => setReview(null)}>Cancel</Button><Button disabled={note.trim().length < 20} onClick={() => { submitReviewRequest("s1", p.name, review!.iv.company, review!.skill, review!.from, review!.to, note.trim()); setReview(null); toast.success("Sent. An admin will review it and tell you the result."); }}>Send to admin</Button></>}>
        {review && <div className="space-y-3"><p>{review.iv.company} lowered <b>{review.skill}</b> from {review.from} to {review.to}.</p>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={4} aria-label="Why it's not fair" placeholder="Why do you think it's not fair? At least 20 characters." className="w-full rounded-md border border-input bg-card p-2.5 text-sm outline-none focus:border-signal" /></div>}
      </CenterDialog>
    </div>
  );
}
