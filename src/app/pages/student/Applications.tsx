import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";
import { currentStudent } from "../../api/studentView";
import { toast } from "sonner";
import { Lightbulb, BellRing, CalendarDays, Check, ChevronDown, Columns3, HelpCircle, List, StickyNote } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { KpiCard, KpiRow } from "../../components/ui/KpiCard";
import { ResultsLine, ToolbarBox } from "../../components/ui/PageToolbar";
import { CenterDialog, SidePanel } from "../../components/ui/SidePanel";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { apiEnabled } from "../../api/client";
import { activityApps, askReschedule, hydrateActivity, replyOffer, setReminder, withdrawApp } from "../../api/studentData";
import { getCompanyById } from "../../data/companyData";
import { cn } from "../../utils/cn";
import { usePrefs, setPrefs, toggleIn } from "../../data/studentPrefs";
import { InterviewThread } from "../../components/InterviewThread";
import { InterviewThreadApi } from "../../components/student/InterviewThreadApi";
import { MESSAGE_MAX, addInterviewMessage, markRepliesRead, unreadReplies } from "../../data/hiring";
import { COMPANY_NAME, acceptOffer, requestReview, studentAcceptInterview, studentRequestReschedule, studentTips, useHiring } from "../../data/hiring";
import { MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";

type AppStatus = "Applied" | "Shortlisted" | "Interview" | "Matched" | "In Training" | "Rejected" | "Withdrawn";

interface Application {
  id: string;
  opportunityId: string;
  status: AppStatus;
  matchScore: number;
  appliedAt: string; // ISO
  updatedAt: string; // ISO
  interviewDate?: string;
  trainingStartDate?: string;
  nextAction: string;
  history: { date: string; action: string; actor: string; note?: string }[];
}

const STEPS: AppStatus[] = ["Applied", "Shortlisted", "Interview", "Matched", "In Training"];

const STATUS_TEXT: Record<AppStatus, string> = {
  Applied: "Your application was sent. You are still available.",
  Shortlisted: "The company marked you as a strong fit. You are still available.",
  Interview: "An interview is set. You can have several interviews at once and keep applying.",
  Matched: "You accepted an offer. You stay available until training starts.",
  "In Training": "Training has started. You can't apply to new roles and don't appear in company searches.",
  Rejected: "The company did not continue with your application.",
  Withdrawn: "You withdrew this application.",
};

const BADGE: Record<AppStatus, "status-neutral" | "status-waiting" | "status-progress" | "status-positive" | "status-negative"> = {
  Applied: "status-neutral", Shortlisted: "status-progress", Interview: "status-progress",
  Matched: "status-positive", "In Training": "status-positive", Rejected: "status-negative", Withdrawn: "status-neutral",
};

const INITIAL: Application[] = [
  { id: "app1", opportunityId: "o4", status: "Applied", matchScore: 65, appliedAt: "2026-05-12", updatedAt: "2026-05-12", nextAction: "Waiting for the company to review",
    history: [{ date: "May 12, 10:00 AM", action: "Application sent", actor: "You" }] },
  { id: "app2", opportunityId: "o2", status: "Shortlisted", matchScore: 89, appliedAt: "2026-05-10", updatedAt: "2026-05-12", nextAction: "Waiting for an interview invite",
    history: [{ date: "May 10, 2:00 PM", action: "Application sent", actor: "You" }, { date: "May 11, 9:30 AM", action: "Profile reviewed", actor: "DataPulse" }, { date: "May 12, 3:00 PM", action: "Shortlisted", actor: "DataPulse" }] },
  { id: "app3", opportunityId: "o1", status: "Interview", matchScore: 94, appliedAt: "2026-05-08", updatedAt: "2026-05-13", interviewDate: "2026-05-18T10:00", nextAction: "Attend the interview",
    history: [{ date: "May 8, 11:00 AM", action: "Application sent", actor: "You" }, { date: "May 10, 2:00 PM", action: "Shortlisted", actor: "Stellar Cloud" }, { date: "May 12, 4:00 PM", action: "Interview invite", actor: "Stellar Cloud" }, { date: "May 13, 9:00 AM", action: "Interview scheduled", actor: "Matchline" }] },
  { id: "app4", opportunityId: "o3", status: "Interview", matchScore: 82, appliedAt: "2026-05-06", updatedAt: "2026-05-14", interviewDate: "2026-05-22T11:30", nextAction: "Attend the interview",
    history: [{ date: "May 6, 3:00 PM", action: "Application sent", actor: "You" }, { date: "May 8, 1:00 PM", action: "Shortlisted", actor: "Stellar Cloud" }, { date: "May 14, 10:00 AM", action: "Interview invite accepted", actor: "You" }] },
  { id: "app5", opportunityId: "o5", status: "Matched", matchScore: 86, appliedAt: "2026-04-28", updatedAt: "2026-05-15", trainingStartDate: "2026-06-01", nextAction: "Training starts June 1",
    history: [{ date: "Apr 28", action: "Application sent", actor: "You" }, { date: "May 1", action: "Shortlisted", actor: "DataPulse" }, { date: "May 8", action: "Interview done", actor: "You" }, { date: "May 15", action: "Offer accepted", actor: "You", note: "Training starts June 1" }] },
  { id: "app6", opportunityId: "o6", status: "Rejected", matchScore: 58, appliedAt: "2026-04-20", updatedAt: "2026-05-02", nextAction: "No action needed",
    history: [{ date: "Apr 20", action: "Application sent", actor: "You" }, { date: "May 2", action: "Not selected", actor: "TechNova" }] },
];

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const fmtTime = (iso: string) => new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

type ChipKey = AppStatus;
type SortKey = "updated" | "match" | "applied";
const SORTS: Record<SortKey, { label: string; cmp: (a: Application, b: Application) => number }> = {
  updated: { label: "Recently updated", cmp: (a, b) => b.updatedAt.localeCompare(a.updatedAt) },
  match: { label: "Highest match", cmp: (a, b) => b.matchScore - a.matchScore },
  applied: { label: "Date applied", cmp: (a, b) => b.appliedAt.localeCompare(a.appliedAt) },
};

// The pipeline for one application: five steps on a line, the current one in the signal colour.
function Stepper({ status }: { status: AppStatus }) {
  const closed = status === "Rejected" || status === "Withdrawn";
  const at = closed ? -1 : STEPS.indexOf(status);
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label={`Progress: ${status}`}>
      {STEPS.map((s, i) => {
        const done = i < at, now = i === at;
        return (
          <li key={s} className="min-w-0">
            <div className={cn("h-1.5 rounded-full", done ? "bg-foreground" : now ? "bg-signal" : "bg-muted")} />
            <span className={cn("mt-1.5 block truncate text-xs", now ? "font-semibold text-signal" : done ? "text-foreground" : "text-muted-foreground")}>
              {now && <span className="sr-only">Current step: </span>}{s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function StudentApplications() {
  const navigate = useNavigate();
  const student = currentStudent();
  const [rawApps, setApps] = useState<Application[]>(() => (apiEnabled ? (activityApps as Application[]) : INITIAL));
  // Applications to Stellar Cloud follow the company's decisions (shared hiring data).
  const hiring = useHiring();
  const apps = useMemo(() => rawApps.map((a) => {
    const e = apiEnabled ? undefined : hiring.entries.find((x) => x.candidateId === "s1" && x.opportunityId === a.opportunityId);
    if (!e || a.status === "Withdrawn") return a;
    const status: AppStatus = e.stage === "Rejected" ? "Rejected" : e.stage;
    if (status === a.status && e.interview?.at === a.interviewDate) return a;
    const extra = status === "Matched" ? { nextAction: "Accept or decline the offer", history: [...a.history, { date: "Today", action: "Offer received", actor: COMPANY_NAME }] }
      : status === "In Training" ? { nextAction: "Training has started", history: [...a.history, { date: "Today", action: "Offer accepted, training started", actor: "You" }] }
      : status === "Rejected" ? { nextAction: "No action needed", history: [...a.history, { date: "Today", action: e.rejection?.when === "interview" ? "Role closed after interview" : "Not selected", actor: COMPANY_NAME }] }
      : {};
    return { ...a, status, interviewDate: e.interview?.at ?? a.interviewDate, updatedAt: e.updatedAt, ...extra };
  }), [rawApps, hiring.entries]);
  const tips = studentTips("s1");
  // Opening an application marks the company's replies as seen.
  const entryFor = (a: Application) => hiring.entries.find((x) => x.candidateId === "s1" && x.opportunityId === a.opportunityId);
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<ChipKey[]>([]);
  const [sort, setSort] = useState<SortKey>("updated");
  const [openId, setOpenId] = useState<string | null>(null);
  const [guide, setGuide] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [withdrawReason, setWithdrawReason] = useState(""), [withdrawText, setWithdrawText] = useState("");
  const [askTime, setAskTime] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptNote, setAcceptNote] = useState("");
  const [askNote, setAskNote] = useState("I have an exam at that time. Any time after 2 PM works.");
  // Board (Kanban, the default) or List; the choice is remembered in this browser.
  const [view, setViewState] = useState<"board" | "list">(() => {
    try { return localStorage.getItem("matchline-activity-view") === "list" ? "list" : "board"; } catch { return "board"; }
  });
  const setView = (v: "board" | "list") => { setViewState(v); try { localStorage.setItem("matchline-activity-view", v); } catch { /* storage blocked */ } };
  const [mobileStage, setMobileStage] = useState<AppStatus>("Interview");
  const [showClosed, setShowClosed] = useState(false);
  const selected = apps.find((a) => a.id === openId) ?? null;
  useEffect(() => { const e = selected && entryFor(selected); if (e) markRepliesRead(e.id); }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps

  const prefs = usePrefs();
  // Interviews tomorrow with a reminder on: shown as a banner (the backend will also email it).
  type ApiExtra = { interviewId?: string; requestNote?: string; remind?: boolean };
  const extra = (a: Application) => a as Application & ApiExtra;
  const reminderOn = (a: Application) => (apiEnabled ? !!extra(a).remind : prefs.reminders.includes(a.id));
  const toggleReminder = async (a: Application) => {
    if (apiEnabled) {
      const id = extra(a).interviewId; if (!id) return;
      try { await setReminder(id, !extra(a).remind); setApps((await hydrateActivity()) as Application[]); toast(!extra(a).remind ? "We'll remind you a day before the interview." : "Reminder turned off."); }
      catch (e) { toast.error((e as Error).message); }
      return;
    }
    const on = !prefs.reminders.includes(a.id);
    setPrefs((p) => ({ ...p, reminders: toggleIn(p.reminders, a.id) }));
    toast(on ? "We'll remind you a day before the interview." : "Reminder turned off.");
  };

  const dueTomorrow = apps.filter((a) => a.status === "Interview" && a.interviewDate && reminderOn(a) && daysBetween(MOCK_TODAY, a.interviewDate.slice(0, 10)) === 1);
  // A closed or filled role drops out of the open list, so fall back to what the application itself carries.
  const oppOf = (a: Application) => OPPORTUNITIES.find((o) => o.id === a.opportunityId) ?? ({ id: a.opportunityId, title: (a as { title?: string }).title ?? "Closed role", companyName: (a as { companyName?: string }).companyName ?? "", companyId: (a as { companyId?: string }).companyId ?? "", city: "" } as unknown as (typeof OPPORTUNITIES)[number]);

  const base = useMemo(() => {
    const q = search.trim().toLowerCase();
    return apps.filter((a) => !q || `${oppOf(a).title} ${oppOf(a).companyName}`.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apps, search]);
  const list = base.filter((a) => chips.length === 0 || chips.includes(a.status)).sort(SORTS[sort].cmp);
  const chipStatuses: ChipKey[] = ["Applied", "Shortlisted", "Interview", "Matched", "Rejected"];
  const chipList = chipStatuses.map((s) => ({ key: s, label: s, count: base.filter((a) => a.status === s).length }));
  const toggle = (k: ChipKey) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));

  const active = apps.filter((a) => STEPS.includes(a.status) && a.status !== "In Training");
  const interviews = apps.filter((a) => a.status === "Interview" && a.interviewDate).sort((a, b) => a.interviewDate!.localeCompare(b.interviewDate!));
  const matched = apps.find((a) => a.status === "Matched");
  const waiting = apps.filter((a) => a.status === "Applied").length;
  const avgMatch = active.length ? Math.round(active.reduce((n, a) => n + a.matchScore, 0) / active.length) : 0;

  // Withdraw in 3 stages (plan V2 student 6.8): before an interview the reason is optional; after
  // accepting an interview time it's required and under 24 hours counts as a no-show; after
  // accepting an offer it's required and the profile shows "Withdrew after accepting".
  const stage: "applied" | "interview" | "offer" = selected?.status === "Matched" ? "offer" : selected?.status === "Interview" && selected.interviewDate ? "interview" : "applied";
  const hoursToInterview = selected?.interviewDate ? (new Date(selected.interviewDate).getTime() - new Date(`${MOCK_TODAY}T12:00`).getTime()) / 3_600_000 : Infinity;
  const late = stage === "interview" && hoursToInterview < 24;
  const reasonOk = stage === "applied" || (!!withdrawReason && (withdrawReason !== "Other" || withdrawText.trim().length >= 5));
  const withdraw = async () => {
    if (!selected || !reasonOk) return;
    const why = withdrawReason === "Other" ? withdrawText.trim() : withdrawReason;
    if (apiEnabled) {
      try { await withdrawApp(selected.id, why || "No reason given"); setApps((await hydrateActivity()) as Application[]); setConfirmWithdraw(false); setWithdrawReason(""); setWithdrawText(""); toast.success(`Application to ${oppOf(selected).companyName} withdrawn`); }
      catch (e) { toast.error((e as Error).message); }
      return;
    }
    const note = stage === "offer" ? "Withdrew after accepting" : late ? "Cancelled less than 24 hours before the interview" : "Application withdrawn";
    setApps((p) => p.map((a) => (a.id === selected.id ? { ...a, status: "Withdrawn", updatedAt: "2026-05-17", nextAction: "No action needed", history: [...a.history, { date: "Today", action: why ? `${note}: ${why}` : note, actor: "You" }] } : a)));
    setConfirmWithdraw(false); setWithdrawReason(""); setWithdrawText("");
    toast.success(`Application to ${oppOf(selected).companyName} withdrawn`);
  };

  const sel = selected ? oppOf(selected) : null;

  const BoardCard = ({ a }: { a: Application }) => {
    const o = oppOf(a);
    return (
      <button type="button" onClick={() => setOpenId(a.id)} className="w-full space-y-2 rounded-md border border-card-border bg-card p-3 text-left shadow-soft transition-colors hover:border-secondary-border-hover">
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 items-center gap-2">
            <InitialsAvatar name={o.companyName} src={getCompanyById(o.companyId)?.logo} kind="company" size="sm" className="size-8 shrink-0" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold leading-snug">{o.title}</span>
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                {o.companyName}
                {prefs.notes[a.id] && <StickyNote className="size-3 shrink-0" aria-label="Has a note" />}
                {entryFor(a) && unreadReplies(entryFor(a)!) > 0 && <span className="rounded-sm bg-signal px-1 text-[10px] font-semibold text-on-signal">New reply</span>}
              </span>
            </span>
          </span>
          <span className={cn("shrink-0 rounded-sm px-1.5 py-0.5 text-sm font-bold tabular-nums", a.matchScore >= 70 ? "bg-signal-tint text-signal" : "bg-muted")}>{a.matchScore}%</span>
        </span>
        {a.interviewDate && a.status === "Interview" ? (
          <span className="flex items-center gap-1 rounded bg-signal-tint px-2 py-1 text-xs font-medium text-signal">
            <CalendarDays className="size-3.5" aria-hidden="true" />{fmtTime(a.interviewDate)}
            {reminderOn(a) && <BellRing className="ml-auto size-3.5" aria-label="Reminder on" />}
          </span>
        ) : (
          <span className="block text-xs text-muted-foreground">{a.nextAction}</span>
        )}
      </button>
    );
  };

  const Board = () => {
    const open = list.filter((a) => STEPS.includes(a.status));
    const closed = list.filter((a) => !STEPS.includes(a.status));
    return (
      <div className="space-y-3">
        {/* Phones: one stage at a time */}
        <div className="flex gap-1 overflow-x-auto md:hidden" role="tablist" aria-label="Stage">
          {STEPS.map((st) => (
            <button key={st} type="button" role="tab" aria-selected={mobileStage === st} onClick={() => setMobileStage(st)}
              className={cn("shrink-0 rounded-full px-3 py-1.5 text-sm", mobileStage === st ? "bg-primary text-primary-foreground" : "bg-muted")}>
              {st} <span className="tabular-nums opacity-70">{open.filter((a) => a.status === st).length}</span>
            </button>
          ))}
        </div>
        <div className="grid gap-3 md:grid-cols-5">
          {STEPS.map((st) => {
            const col = open.filter((a) => a.status === st);
            return (
              <section key={st} aria-label={st} className={cn("min-w-0 flex-col gap-2", mobileStage !== st ? "hidden md:flex" : "flex")}>
                <h3 className="hidden items-center justify-between px-1 text-sm font-semibold md:flex">
                  <span className={cn(st === "Interview" && col.length > 0 && "text-signal")}>{st}</span>
                  <span className="tabular-nums text-muted-foreground">{col.length}</span>
                </h3>
                <div className="min-h-40 flex-1 space-y-2 rounded-lg bg-muted p-2">
                  {col.map((a) => <BoardCard key={a.id} a={a} />)}
                  {col.length === 0 && <p className="px-2 py-6 text-center text-xs text-muted-foreground">{st === "In Training" ? "Your training will show here once it starts." : "Nothing here yet"}</p>}
                </div>
              </section>
            );
          })}
        </div>
        {closed.length > 0 && (
          <div className="rounded-lg border border-card-border bg-card shadow-soft">
            <button type="button" aria-expanded={showClosed} onClick={() => setShowClosed((v) => !v)} className="flex w-full items-center justify-between px-4 py-3 text-sm">
              <span><span className="font-medium">{closed.length} closed application{closed.length === 1 ? "" : "s"}</span> <span className="text-muted-foreground">· not selected or withdrawn</span></span>
              <ChevronDown className={cn("size-4 transition-transform", showClosed && "rotate-180")} aria-hidden="true" />
            </button>
            {showClosed && (
              <ul className="divide-y divide-divider border-t border-divider">
                {closed.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => setOpenId(a.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-quiet-hover">
                      <Badge variant={BADGE[a.status]}>{a.status}</Badge>
                      <span className="min-w-0 flex-1 truncate">{oppOf(a).title} · {oppOf(a).companyName}</span>
                      <span className="text-muted-foreground">{fmtDay(a.updatedAt)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {dueTomorrow.map((a) => (
        <div key={a.id} role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-signal bg-signal-tint px-4 py-3 text-sm">
          <BellRing className="size-4 shrink-0 text-signal" aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="font-semibold">Tomorrow:</span> interview with {oppOf(a).companyName} for {oppOf(a).title} at {new Date(a.interviewDate!).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}.</span>
          <Button size="sm" variant="secondary" onClick={() => setOpenId(a.id)}>Open</Button>
        </div>
      ))}

      {tips.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-card-border bg-card px-4 py-3 text-sm shadow-soft">
          <Lightbulb className="size-4 shrink-0 text-signal" aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="font-semibold">Tip from a recent interview:</span> review {tips.join(", ")} before your next interview. Only you see this.</span>
          <Button size="sm" variant="quiet" onClick={() => navigate("/student/update-profile?tab=technical")}>Update skills</Button>
          {hiring.appeals.includes("s1")
            ? <span className="text-xs text-muted-foreground">Review requested</span>
            : <Button size="sm" variant="secondary" onClick={() => { requestReview("s1"); toast("An admin will look at your profile and reply within 3 working days."); }}>Ask for a review</Button>}
        </div>
      )}

      <KpiRow>
        <KpiCard label="Active applications" value={active.length} hint={waiting ? `${waiting} waiting for review` : "All reviewed"} onClick={() => setChips([])} />
        <KpiCard
          label="Upcoming interviews" value={interviews.length} accent={interviews.length > 0}
          hint={interviews[0] ? `Next: ${fmtTime(interviews[0].interviewDate!)}` : "None scheduled"}
          onClick={() => setChips(["Interview"])}
        />
        <KpiCard label="Matched" value={matched ? 1 : 0} hint={matched?.trainingStartDate ? `Training starts ${fmtDay(matched.trainingStartDate)}` : "No offer yet"} onClick={() => setChips(["Matched"])} />
        <KpiCard label="Average match" value={`${avgMatch}%`} hint={apps.some((a) => a.status === "In Training") || student.status === "In Training" ? "In training: applying is paused" : "You can still apply"} />
      </KpiRow>

      <ToolbarBox
        search={search} onSearch={setSearch} searchLabel="Search applications" placeholder="Search by role or company"
        sort={sort} sorts={(Object.keys(SORTS) as SortKey[]).map((k) => ({ key: k, label: SORTS[k].label }))} onSort={setSort}
        chips={chipList} active={chips} onToggle={toggle}
      >
        <div role="group" aria-label="View" className="mr-1 inline-flex rounded-md border border-input p-0.5">
          {([["board", "Board", Columns3], ["list", "List", List]] as const).map(([v, l, I]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-sm", view === v ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:bg-quiet-hover hover:text-foreground")}>
              <I className="size-4" aria-hidden="true" />{l}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setGuide(true)} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover">
          <HelpCircle className="size-4" aria-hidden="true" />Status guide
        </button>
      </ToolbarBox>

      {list.length > 0 && <ResultsLine shown={list.length} total={apps.length} noun="applications" extra={`sorted by ${SORTS[sort].label.toLowerCase()}`} />}

      {list.length > 0 && view === "board" ? (
        <Board />
      ) : list.length > 0 ? (
        <ul className="space-y-3">
          {list.map((a) => {
            const o = oppOf(a);
            return (
              <li key={a.id}>
                <button type="button" onClick={() => setOpenId(a.id)} className="grid w-full gap-4 rounded-lg border border-card-border bg-card p-4 text-left shadow-soft transition-colors hover:border-secondary-border-hover md:grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_auto] md:items-center">
                  <span className="flex min-w-0 items-center gap-3">
                    <InitialsAvatar name={o.companyName} src={getCompanyById(o.companyId)?.logo} kind="company" size="sm" className="size-10" />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{o.title}</span>
                      <span className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
                        {o.companyName} · Applied {fmtDay(a.appliedAt)}
                        {prefs.notes[a.id] && <StickyNote className="size-3.5 shrink-0" aria-label="Has a note" />}
                        {entryFor(a) && unreadReplies(entryFor(a)!) > 0 && <span className="rounded-sm bg-signal px-1.5 text-[11px] font-semibold text-on-signal">New reply</span>}
                        {reminderOn(a) && a.status === "Interview" && <BellRing className="size-3.5 shrink-0 text-signal" aria-label="Reminder on" />}
                      </span>
                    </span>
                  </span>
                  {a.status === "Rejected" || a.status === "Withdrawn" ? (
                    <span className="flex items-center gap-2 text-sm text-muted-foreground"><Badge variant={BADGE[a.status]}>{a.status}</Badge>{a.status === "Rejected" ? "Not selected" : "You withdrew"} · {fmtDay(a.updatedAt)}</span>
                  ) : (
                    <span className="block">
                      <Stepper status={a.status} />
                      <span className="mt-2 flex items-center gap-1.5 text-sm">
                        {a.interviewDate && <CalendarDays className="size-4 text-signal" aria-hidden="true" />}
                        {a.interviewDate ? `Interview ${fmtTime(a.interviewDate)}` : a.nextAction}
                      </span>
                    </span>
                  )}
                  <MatchScore score={a.matchScore} variant="pill" className="justify-self-start md:justify-self-end" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-lg border border-card-border bg-card px-6 py-12 text-center shadow-soft">
          <h2 className="text-lg font-semibold">No applications match</h2>
          <p className="mt-1 text-sm text-muted-foreground">Remove a filter, or find a role to apply to.</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="secondary" onClick={() => { setChips([]); setSearch(""); }}>Clear filters</Button>
            <Button onClick={() => navigate("/student/opportunities")}>Browse roles</Button>
          </div>
        </div>
      )}

      <SidePanel
        open={!!selected} onOpenChange={(o) => !o && setOpenId(null)}
        title={sel?.title} subtitle={sel && <><Link to={`/student/companies/${sel.companyId}`} className="hover:underline">{sel.companyName}</Link> · {sel.city}</>}
        leading={sel && <InitialsAvatar name={sel.companyName} src={getCompanyById(sel.companyId)?.logo} kind="company" />}
        footer={selected && sel && <>
          <Button size="sm" variant="secondary" onClick={() => navigate(`/student/opportunities?opportunity=${sel.id}`)}>View role</Button>
          <Button size="sm" variant="secondary" onClick={() => navigate(`/student/companies/${sel.companyId}`)}>View company</Button>
          {apiEnabled && selected.status === "Matched" && <>
            <Button size="sm" variant="secondary" onClick={async () => { try { await replyOffer(selected.id, false); setApps((await hydrateActivity()) as Application[]); toast("Offer declined."); } catch (e) { toast.error((e as Error).message); } }}>Decline offer</Button>
            <Button size="sm" onClick={async () => { try { await replyOffer(selected.id, true); setApps((await hydrateActivity()) as Application[]); toast.success("Offer accepted. Training starts and your other applications are closed."); } catch (e) { toast.error((e as Error).message); } }}>Accept offer</Button>
          </>}
          {!apiEnabled && selected.status === "Matched" && entryFor(selected)?.offer && !entryFor(selected)?.offer?.accepted && (
            <Button size="sm" onClick={() => {
              acceptOffer(entryFor(selected)!.id);
              // Training lock: every other open application closes.
              setApps((p) => p.map((x) => (x.id !== selected.id && !["Rejected", "Withdrawn", "In Training"].includes(x.status)
                ? { ...x, status: "Withdrawn", nextAction: "Closed because your training started", history: [...x.history, { date: "Today", action: "Closed: training started elsewhere", actor: "Matchline" }] } : x)));
              toast.success("Offer accepted. Training starts and your other applications are closed.");
            }}>Accept offer</Button>
          )}
          {selected.status === "Interview" && entryFor(selected)?.interview?.status === "pending" && (
            <Button size="sm" onClick={() => setAccepting(true)}>Accept interview</Button>
          )}
          {selected.status === "Interview" && !(apiEnabled && extra(selected).requestNote) && (!apiEnabled || extra(selected).interviewId) && (
            <Button size="sm" variant="secondary" onClick={() => setAskTime(true)}>Ask to reschedule</Button>
          )}
          {selected.status === "Interview" && selected.interviewDate && (
            <Button size="sm" variant="secondary" onClick={() => navigate(`/student/interview-prep?o=${selected.opportunityId}`)}>Prepare</Button>
          )}
          {!["In Training", "Rejected", "Withdrawn"].includes(selected.status) && (
            <Button size="sm" variant="danger" className="ml-auto" onClick={() => setConfirmWithdraw(true)}>Withdraw</Button>
          )}
        </>}
      >
        {selected && (
          <>
            <section className="flex items-center gap-4">
              <MatchScore score={selected.matchScore} variant="pill" />
              <div className="min-w-0 text-sm">
                <Badge variant={BADGE[selected.status]}>{selected.status}</Badge>
                <p className="mt-1 text-muted-foreground">{STATUS_TEXT[selected.status]}</p>
              </div>
            </section>
            {STEPS.includes(selected.status) && <Stepper status={selected.status} />}
            {(selected.interviewDate || selected.trainingStartDate) && (
              <p className="flex items-center gap-2 rounded-md bg-signal-tint px-3 py-2.5 text-sm font-medium text-signal">
                <CalendarDays className="size-4" aria-hidden="true" />
                {selected.interviewDate ? `Interview on ${fmtTime(selected.interviewDate)}` : `Training starts ${fmtDay(selected.trainingStartDate!)}`}
              </p>
            )}
            {apiEnabled && extra(selected).requestNote && (
              <p className="rounded-md bg-status-waiting-bg px-3 py-2.5 text-sm text-status-waiting">You asked for another time: "{extra(selected).requestNote}". The time above stays until {sel?.companyName || "the company"} answers.</p>
            )}
            {apiEnabled && (selected as { interviewId?: string }).interviewId && <InterviewThreadApi interviewId={(selected as { interviewId?: string }).interviewId!} />}
            {entryFor(selected)?.interview && (
              <InterviewThread e={entryFor(selected)!} side="student" title="Question about this interview" companyName={COMPANY_NAME} />
            )}
            {selected.status === "Interview" && (
              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-md border border-card-border px-3 py-2.5 text-sm">
                <span className="flex items-center gap-2"><BellRing className="size-4 text-signal" aria-hidden="true" />Remind me a day before</span>
                <input type="checkbox" role="switch" checked={reminderOn(selected)} onChange={() => void toggleReminder(selected)} className="size-4 accent-[var(--signal)]" />
              </label>
            )}
            <section>
              <label htmlFor="app-note" className="mb-1.5 flex items-center justify-between text-sm font-semibold">
                My notes <span className="text-xs font-normal text-muted-foreground">Only you can see these</span>
              </label>
              <textarea
                id="app-note" rows={3} maxLength={500}
                value={prefs.notes[selected.id] ?? ""}
                onChange={(e) => { const v = e.target.value; setPrefs((p) => ({ ...p, notes: { ...p.notes, [selected.id]: v } })); }}
                placeholder="Questions to ask, people you met, what to prepare…"
                className="w-full resize-y rounded-md border border-input bg-card px-3 py-2 text-sm"
              />
              <span className="text-xs text-muted-foreground">Saved automatically</span>
            </section>
            <section>
              <h3 className="mb-3 text-sm font-semibold">History</h3>
              <ol className="space-y-3">
                {selected.history.map((h, i) => (
                  <li key={i} className="flex gap-3 text-sm">
                    <span className={cn("mt-0.5 grid size-5 shrink-0 place-items-center rounded-full", i === selected.history.length - 1 ? "bg-signal text-on-signal" : "bg-muted")}>
                      <Check className="size-3" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="font-medium">{h.action}</span>
                      <span className="block text-xs text-muted-foreground">{h.date} · {h.actor}</span>
                      {h.note && <span className="block text-xs">{h.note}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </SidePanel>

      <CenterDialog
        open={confirmWithdraw} onOpenChange={setConfirmWithdraw}
        title={sel ? `Withdraw from ${sel.companyName}?` : "Withdraw?"}
        footer={<><Button variant="secondary" onClick={() => setConfirmWithdraw(false)}>Keep application</Button><Button variant="danger" disabled={!reasonOk} onClick={withdraw}>Withdraw</Button></>}
      >
        <div className="space-y-3">
          {stage === "applied" && <p className="text-muted-foreground">The company will no longer see this application. You can apply again later if the role is still open.</p>}
          {stage === "interview" && <p className={late ? "rounded-md bg-status-negative-bg p-3 text-sm text-status-negative" : "text-muted-foreground"}>{late ? "Your interview is less than 24 hours away. Cancelling now counts like a no-show on your profile." : "This cancels your interview. Cancelling 24 hours or more before has no effect on your profile."}</p>}
          {stage === "offer" && <p className="rounded-md bg-status-negative-bg p-3 text-sm text-status-negative">You accepted this offer. Withdrawing shows "Withdrew after accepting" on your profile, because the seat was held for you.</p>}
          <label className="block"><span className="mb-1 block font-medium">Reason {stage === "applied" ? <span className="font-normal text-muted-foreground">(optional)</span> : <span className="font-normal text-muted-foreground">(required, the company sees it)</span>}</span>
            <select value={withdrawReason} onChange={(e) => setWithdrawReason(e.target.value)} className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm">
              <option value="">Choose a reason</option>{["I accepted another offer", "The timing or length doesn't suit me", "The location or work mode doesn't suit me", "The role isn't what I expected", "Personal reasons", "Other"].map((r) => <option key={r}>{r}</option>)}
            </select></label>
          {withdrawReason === "Other" && <input value={withdrawText} onChange={(e) => setWithdrawText(e.target.value)} placeholder="Tell us briefly" aria-label="Other reason" className="h-10 w-full rounded-md border border-input bg-card px-3 text-sm" />}
        </div>
      </CenterDialog>

      <CenterDialog open={guide} onOpenChange={setGuide} title="Status guide" width="max-w-lg">
        <dl className="space-y-3">
          {(["Applied", "Shortlisted", "Interview", "Matched", "In Training", "Rejected"] as AppStatus[]).map((s) => (
            <div key={s} className="flex items-start gap-3">
              <dt className="w-24 shrink-0"><Badge variant={BADGE[s]}>{s}</Badge></dt>
              <dd className="text-muted-foreground">{STATUS_TEXT[s]}</dd>
            </div>
          ))}
        </dl>
      </CenterDialog>
      <CenterDialog open={accepting} onOpenChange={setAccepting} title="Accept the interview"
        footer={<><Button variant="secondary" onClick={() => setAccepting(false)}>Cancel</Button>
          <Button onClick={() => {
            const e = selected && entryFor(selected);
            if (e) { studentAcceptInterview(e.id); if (acceptNote.trim()) addInterviewMessage(e.id, "student", acceptNote); }
            setAccepting(false); setAcceptNote("");
            toast.success(acceptNote.trim() ? "Interview confirmed. Your question was sent." : "Interview confirmed");
          }}>Accept</Button></>}>
        {selected?.interviewDate && <p className="mb-3 text-muted-foreground">{fmtTime(selected.interviewDate)} with {sel?.companyName}.</p>}
        <label className="block space-y-1"><span className="font-medium">Anything to ask before the interview? <span className="font-normal text-muted-foreground">(optional)</span></span>
          <textarea rows={3} maxLength={MESSAGE_MAX} value={acceptNote} onChange={(ev) => setAcceptNote(ev.target.value)} placeholder="e.g. Should I come to Building A or B?" className="w-full rounded-md border border-input bg-card px-3 py-2" /></label>
      </CenterDialog>
      <CenterDialog open={askTime} onOpenChange={setAskTime} title="Ask for another time"
        footer={<><Button variant="secondary" onClick={() => setAskTime(false)}>Cancel</Button>
          <Button disabled={apiEnabled && askNote.trim().length < 10} onClick={async () => {
            if (apiEnabled) {
              const id = selected && extra(selected).interviewId; if (!id) return;
              try { await askReschedule(id, askNote); setApps((await hydrateActivity()) as Application[]); }
              catch (err) { toast.error((err as Error).message); return; }
              setAskTime(false); setAskNote("");
              toast.success(`Request sent to ${sel?.companyName}. They will keep the time or propose a new one.`);
              return;
            }
            const e = selected && entryFor(selected);
            if (e) studentRequestReschedule(e.id, askNote);
            setAskTime(false);
            toast.success(`Request sent to ${sel?.companyName}. They will propose a new time.`);
          }}>Send request</Button></>}>
        <label className="block space-y-1"><span className="font-medium">When works for you?</span>{apiEnabled && <span className="block text-xs text-muted-foreground">At least 10 characters, e.g. "Any time Sunday or Monday afternoon".</span>}
          <textarea rows={3} value={askNote} onChange={(ev) => setAskNote(ev.target.value)} className="w-full rounded-md border border-input bg-card px-3 py-2" /></label>
      </CenterDialog>
    </div>
  );
}
