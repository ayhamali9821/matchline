import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import { Bell, CalendarClock, Check, ChevronLeft, ChevronRight, Download, ExternalLink, Eye, MapPin, Plus, Video, X } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { CenterDialog, SidePanel } from "../../components/ui/SidePanel";
import { RejectDialog } from "../../components/company/RejectDialog";
import { fmtAt, roleTitle, TZ } from "../../components/company/HiringActions";
import {
  COMPANY_ROLES, acceptRequestedTime, cancelInterview, candidateById, interviewStatus, markInterviewDone, rescheduleInterview,
  scheduleInterview, sendOffer, sendReminder, setEntryNotes, useHiring, type Entry, type InterviewStatus,
} from "../../data/hiring";
import { MOCK_TODAY } from "../../data/opportunityDetails";
import { downloadCsv } from "../../utils/csv";
import { cn } from "../../utils/cn";

// Interviews: week calendar, then one card per interview whose buttons follow its status.
//   Pending response   View details, Send reminder, Reschedule, Cancel
//   Scheduled          View details, Join meeting (online), Reschedule, Cancel, Mark as completed
//   Reschedule asked   Accept the student's request, Propose another time
//   Completed          View details, Send offer, Reject (calibration dialog)
//   Cancelled          View details

const STATUS: Record<InterviewStatus, { label: string; badge: "status-neutral" | "status-waiting" | "status-progress" | "status-positive" | "status-negative" }> = {
  pending: { label: "Pending response", badge: "status-waiting" },
  scheduled: { label: "Scheduled", badge: "status-progress" },
  "reschedule-requested": { label: "Reschedule requested", badge: "status-waiting" },
  completed: { label: "Completed", badge: "status-positive" },
  cancelled: { label: "Cancelled", badge: "status-negative" },
};
const RESCHEDULE_REASONS = ["Interviewer not available", "Student asked for another time", "Room or link changed", "Other"];
const CANCEL_REASONS = ["Role filled", "Role closed or paused", "Student withdrew", "Duplicate interview", "Other"];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";
const day = (at: string) => new Date(at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

function weekOf(offset: number) {
  const t = new Date(MOCK_TODAY + "T00:00");
  if (t.getDay() === 0) t.setDate(t.getDate() + 1); // on a Sunday, show the week ahead
  const monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
}

// ── Dialogs ─────────────────────────────────────────────────────────────────

function RescheduleDialog({ e, onClose }: { e: Entry; onClose: () => void }) {
  const c = candidateById(e.candidateId);
  const [date, setDate] = useState(e.interview!.at.slice(0, 10));
  const [time, setTime] = useState(e.interview!.at.slice(11, 16));
  const [duration, setDuration] = useState(e.interview!.duration ?? 45);
  const [reason, setReason] = useState(e.interview!.status === "reschedule-requested" ? RESCHEDULE_REASONS[1] : "");
  const [link, setLink] = useState(e.interview!.link ?? "");
  const [msg, setMsg] = useState(`Hello ${c.name.split(" ")[0]},\n\nWe need to move your interview for ${roleTitle(e.opportunityId)}. Please check the new time and confirm it works for you.`);
  const [err, setErr] = useState("");
  const save = () => {
    if (!reason) return setErr("Choose a reason.");
    if (`${date}T${time}` <= `${MOCK_TODAY}T23:59` && date <= MOCK_TODAY) return setErr("Pick a time after today.");
    rescheduleInterview(e.id, `${date}T${time}`, { duration, link: link || undefined });
    toast.success(`New time sent to ${c.name}. They need to confirm it.`);
    onClose();
  };
  return (
    <CenterDialog open onOpenChange={(o) => !o && onClose()} title="Reschedule interview" width="max-w-xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={save}>Send new time</Button></>}>
      <div className="space-y-4">
        <dl className="grid grid-cols-2 gap-2 rounded-md bg-muted p-3">
          <div><dt className="text-xs text-muted-foreground">Candidate</dt><dd className="font-medium">{c.name}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Role</dt><dd className="font-medium">{roleTitle(e.opportunityId)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Current time</dt><dd className="font-medium">{fmtAt(e.interview!.at)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Type</dt><dd className="font-medium">{e.interview!.mode}</dd></div>
        </dl>
        {e.interview!.requestNote && <p className="rounded-md border border-status-waiting/40 bg-status-waiting-bg px-3 py-2 text-status-waiting">Student's note: {e.interview!.requestNote}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="space-y-1"><span className="font-medium">New date</span><input type="date" className={input} value={date} onChange={(ev) => setDate(ev.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Time ({TZ.split("/")[1]})</span><input type="time" className={input} value={time} onChange={(ev) => setTime(ev.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Duration</span>
            <select className={input} value={duration} onChange={(ev) => setDuration(Number(ev.target.value))}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
        </div>
        <label className="block space-y-1"><span className="font-medium">Reason</span>
          <select className={input} value={reason} onChange={(ev) => setReason(ev.target.value)}><option value="">Select a reason</option>{RESCHEDULE_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
        {e.interview!.mode === "Video call" && <label className="block space-y-1"><span className="font-medium">Meeting link</span><input className={input} value={link} onChange={(ev) => setLink(ev.target.value)} /></label>}
        <label className="block space-y-1"><span className="font-medium">Message to the student</span>
          <textarea rows={4} className="w-full rounded-md border border-input bg-card px-3 py-2" value={msg} onChange={(ev) => setMsg(ev.target.value)} /></label>
        {err && <p role="alert" className="text-status-negative">{err}</p>}
      </div>
    </CenterDialog>
  );
}

function CancelDialog({ e, onClose }: { e: Entry; onClose: () => void }) {
  const c = candidateById(e.candidateId);
  const [reason, setReason] = useState("");
  return (
    <CenterDialog open onOpenChange={(o) => !o && onClose()} title={`Cancel the interview with ${c.name}?`}
      footer={<><Button variant="secondary" onClick={onClose}>Keep interview</Button>
        <Button variant="danger" disabled={!reason} onClick={() => { cancelInterview(e.id, reason); toast(`Interview cancelled. ${c.name} was told and moves back to Shortlisted.`); onClose(); }}>Cancel interview</Button></>}>
      <p className="text-muted-foreground">{fmtAt(e.interview!.at)}, {roleTitle(e.opportunityId)}. The student gets a message right away. Cancelling is not a rejection: their profile does not change.</p>
      <label className="mt-3 block space-y-1"><span className="font-medium">Reason</span>
        <select className={input} value={reason} onChange={(ev) => setReason(ev.target.value)}><option value="">Select a reason</option>{CANCEL_REASONS.map((r) => <option key={r}>{r}</option>)}</select></label>
    </CenterDialog>
  );
}

function ScheduleNew({ onClose }: { onClose: () => void }) {
  const { entries } = useHiring();
  const ready = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && e.stage === "Shortlisted");
  const [id, setId] = useState(ready[0]?.id ?? "");
  const [date, setDate] = useState("2026-05-20");
  const [time, setTime] = useState("10:00");
  const [mode, setMode] = useState("Video call");
  const [duration, setDuration] = useState(45);
  const [interviewer, setInterviewer] = useState("Sarah Park");
  return (
    <CenterDialog open onOpenChange={(o) => !o && onClose()} title="Schedule an interview" width="max-w-xl"
      footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button disabled={!id} onClick={() => { scheduleInterview(id, `${date}T${time}`, mode, { duration, interviewer }); toast.success("Invitation sent. It shows as Pending until the student accepts."); onClose(); }}>Send invitation</Button></>}>
      {ready.length === 0 ? <p className="text-muted-foreground">No shortlisted candidates. Shortlist someone in Candidates or Pipeline first.</p> : (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 sm:col-span-2"><span className="font-medium">Candidate (shortlisted)</span>
            <select className={input} value={id} onChange={(ev) => setId(ev.target.value)}>{ready.map((e) => <option key={e.id} value={e.id}>{candidateById(e.candidateId).name} · {roleTitle(e.opportunityId)}</option>)}</select></label>
          <label className="space-y-1"><span className="font-medium">Date</span><input type="date" className={input} value={date} onChange={(ev) => setDate(ev.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Time ({TZ.split("/")[1]})</span><input type="time" className={input} value={time} onChange={(ev) => setTime(ev.target.value)} /></label>
          <label className="space-y-1"><span className="font-medium">Type</span><select className={input} value={mode} onChange={(ev) => setMode(ev.target.value)}><option>Video call</option><option>Room 301</option><option>Phone</option></select></label>
          <label className="space-y-1"><span className="font-medium">Duration</span><select className={input} value={duration} onChange={(ev) => setDuration(Number(ev.target.value))}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
          <label className="space-y-1 sm:col-span-2"><span className="font-medium">Interviewer</span><select className={input} value={interviewer} onChange={(ev) => setInterviewer(ev.target.value)}><option>Sarah Park</option><option>John Smith</option><option>Lina Odeh</option></select></label>
        </div>
      )}
    </CenterDialog>
  );
}

// ── Actions by status ───────────────────────────────────────────────────────

type Open = { kind: "details" | "reschedule" | "cancel" | "reject"; id: string } | null;

function Actions({ e, open, size = "sm", inPanel = false }: { e: Entry; open: (o: Open) => void; size?: "sm" | "md"; inPanel?: boolean }) {
  const st = interviewStatus(e.interview!);
  const c = candidateById(e.candidateId);
  const past = e.interview!.at.slice(0, 10) <= MOCK_TODAY;
  const B = (p: React.ComponentProps<typeof Button>) => <Button size={size} {...p} />;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {!inPanel && <B variant="secondary" onClick={() => open({ kind: "details", id: e.id })}><Eye className="size-4" />View details</B>}
      {st === "pending" && <>
        <B variant="secondary" disabled={!!e.interview!.remindedAt} onClick={() => { sendReminder(e.id); toast.success(`Reminder sent to ${c.name}`); }}><Bell className="size-4" />{e.interview!.remindedAt ? "Reminder sent" : "Send reminder"}</B>
        <B variant="secondary" onClick={() => open({ kind: "reschedule", id: e.id })}><CalendarClock className="size-4" />Reschedule</B>
        <B variant="danger" onClick={() => open({ kind: "cancel", id: e.id })}><X className="size-4" />Cancel</B>
      </>}
      {st === "scheduled" && <>
        {e.interview!.link && <B onClick={() => window.open(e.interview!.link, "_blank", "noopener")}><Video className="size-4" />Join meeting</B>}
        <B variant="secondary" onClick={() => open({ kind: "reschedule", id: e.id })}><CalendarClock className="size-4" />Reschedule</B>
        <B variant="danger" onClick={() => open({ kind: "cancel", id: e.id })}><X className="size-4" />Cancel</B>
        {past && <B variant="secondary" onClick={() => { markInterviewDone(e.id); toast.success("Marked as completed. Decide on an offer next."); }}><Check className="size-4" />Mark as completed</B>}
      </>}
      {st === "reschedule-requested" && <>
        <B onClick={() => { acceptRequestedTime(e.id); toast.success(`Confirmed with ${c.name}`); }}><Check className="size-4" />Keep this time</B>
        <B variant="secondary" onClick={() => open({ kind: "reschedule", id: e.id })}><CalendarClock className="size-4" />Propose another time</B>
      </>}
      {st === "completed" && e.stage === "Interview" && <>
        <B variant="secondary" onClick={() => open({ kind: "reject", id: e.id })}>Reject</B>
        <B onClick={() => { sendOffer(e.id); toast.success(`Offer sent to ${c.name}`); }}><Check className="size-4" />Send offer</B>
      </>}
      {st === "completed" && e.stage !== "Interview" && <span className="text-sm text-muted-foreground">Decision made: {e.stage}</span>}
    </div>
  );
}

function Details({ e, open }: { e: Entry; open: (o: Open) => void }) {
  const navigate = useNavigate();
  const c = candidateById(e.candidateId);
  const i = e.interview!;
  const st = interviewStatus(i);
  return (
    <>
      <section>
        <div className="flex items-center gap-2"><Badge variant={STATUS[st].badge}>{STATUS[st].label}</Badge>{i.remindedAt && st === "pending" && <span className="text-xs text-muted-foreground">Reminder sent today</span>}</div>
        <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div><dt className="text-xs text-muted-foreground">Date and time</dt><dd className="font-medium">{fmtAt(i.at)}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Duration</dt><dd className="font-medium">{i.duration ?? 45} minutes</dd></div>
          <div><dt className="text-xs text-muted-foreground">Type</dt><dd className="font-medium">{i.mode}</dd></div>
          <div><dt className="text-xs text-muted-foreground">Interviewer</dt><dd className="font-medium">{i.interviewer ?? "Not set"}</dd></div>
          {i.link && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Meeting link</dt><dd><a href={i.link} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium underline underline-offset-2">{i.link}<ExternalLink className="size-3" /></a></dd></div>}
          {i.invitedAt && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Invitation sent</dt><dd>{fmtAt(i.invitedAt)} · times in {TZ}</dd></div>}
          {i.cancelReason && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Cancelled</dt><dd>{i.cancelReason}</dd></div>}
          {i.requestNote && <div className="col-span-2"><dt className="text-xs text-muted-foreground">Student asked for another time</dt><dd>{i.requestNote}</dd></div>}
        </dl>
      </section>
      <section className="flex items-center gap-3 rounded-md border border-card-border p-3">
        <InitialsAvatar name={c.name} className="size-12" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-semibold">{c.name}</p>
          <p className="text-muted-foreground">{c.major}, {c.university} · {c.year}</p>
          <button type="button" className="mt-1 text-xs underline underline-offset-2" onClick={() => navigate(`/company/candidates?role=${e.opportunityId}&c=${e.id}`)}>Open profile and skills</button>
        </div>
        <MatchScore score={e.match} variant="pill" />
      </section>
      <label className="block text-sm">
        <span className="mb-1 flex justify-between font-semibold">Interview notes <span className="font-normal text-muted-foreground">Only your company sees these</span></span>
        <textarea rows={3} value={e.notes ?? ""} onChange={(ev) => setEntryNotes(e.id, ev.target.value)} placeholder="Questions to ask, what to check in their projects…" className="w-full rounded-md border border-input bg-card px-3 py-2" />
      </label>
      <Actions e={e} open={open} size="md" inPanel />
    </>
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

export function CompanyInterviews() {
  const navigate = useNavigate();
  const { entries } = useHiring();
  const [tab, setTab] = useState<"upcoming" | "decide" | "past" | "all">("upcoming");
  const [week, setWeek] = useState(0);
  const [search, setSearch] = useState("");
  const [chips, setChips] = useState<InterviewStatus[]>([]);
  const [open, setOpen] = useState<Open>(null);
  const [scheduling, setScheduling] = useState(false);

  const all = useMemo(() => entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && e.interview).sort((a, b) => a.interview!.at.localeCompare(b.interview!.at)), [entries]);
  const sOf = (e: Entry) => interviewStatus(e.interview!);
  const groups = {
    upcoming: all.filter((e) => ["pending", "scheduled", "reschedule-requested"].includes(sOf(e))),
    decide: all.filter((e) => sOf(e) === "completed" && e.stage === "Interview"),
    past: all.filter((e) => sOf(e) === "cancelled" || (sOf(e) === "completed" && e.stage !== "Interview")),
    all,
  };
  const q = search.trim().toLowerCase();
  const shown = groups[tab].filter((e) => (!q || `${candidateById(e.candidateId).name} ${roleTitle(e.opportunityId)}`.toLowerCase().includes(q)) && (chips.length === 0 || chips.includes(sOf(e))));
  const chipList = (["pending", "scheduled", "reschedule-requested", "completed", "cancelled"] as InterviewStatus[])
    .map((k) => ({ key: k, label: STATUS[k].label, count: groups[tab].filter((e) => sOf(e) === k).length })).filter((c) => c.count > 0 || chips.includes(c.key));
  const days = weekOf(week);
  const target = open ? entries.find((e) => e.id === open.id) ?? null : null;

  const exportCsv = () => downloadCsv(`interviews-${MOCK_TODAY}.csv`,
    ["Candidate", "Role", "Date and time", "Duration (min)", "Type", "Interviewer", "Status", "Match %", "Meeting link"],
    shown.map((e) => [candidateById(e.candidateId).name, roleTitle(e.opportunityId), e.interview!.at.replace("T", " "), e.interview!.duration ?? 45, e.interview!.mode, e.interview!.interviewer, STATUS[sOf(e)].label, e.match, e.interview!.link]));

  return (
    <div className="space-y-5">
      <PageTabs label="Interviews" value={tab} onChange={(t) => { setTab(t); setChips([]); }}
        tabs={[{ id: "upcoming", label: "Upcoming", count: groups.upcoming.length }, { id: "decide", label: "Needs a decision", count: groups.decide.length }, { id: "past", label: "Past", count: groups.past.length }, { id: "all", label: "All", count: all.length }]} />

      <section aria-label="Week" className="rounded-lg border border-panel-border bg-panel shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-divider px-4 py-2.5">
          <span className="text-sm font-semibold">{days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} to {days[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })} <span className="font-normal text-muted-foreground">· times in {TZ}</span></span>
          <span className="flex gap-1">
            <Button size="sm" variant="quiet" aria-label="Previous week" onClick={() => setWeek((w) => w - 1)}><ChevronLeft className="size-4" /></Button>
            <Button size="sm" variant="quiet" disabled={week === 0} onClick={() => setWeek(0)}>This week</Button>
            <Button size="sm" variant="quiet" aria-label="Next week" onClick={() => setWeek((w) => w + 1)}><ChevronRight className="size-4" /></Button>
          </span>
        </div>
        <ol className="grid grid-cols-7 divide-x divide-divider">
          {days.map((d) => {
            const k = iso(d);
            const ev = all.filter((e) => e.interview!.at.startsWith(k) && sOf(e) !== "cancelled");
            return (
              <li key={k} className={cn("min-h-28 p-2.5", k === MOCK_TODAY && "bg-signal-tint/50")}>
                <span className="block text-xs text-muted-foreground">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                <span className={cn("block text-lg font-semibold tabular-nums", k === MOCK_TODAY && "text-signal")}>{d.getDate()}</span>
                {ev.map((e) => (
                  <button key={e.id} type="button" onClick={() => setOpen({ kind: "details", id: e.id })}
                    className={cn("mt-1.5 block w-full rounded-md px-2 py-1 text-left text-xs hover:ring-1 hover:ring-signal", sOf(e) === "completed" ? "bg-muted" : sOf(e) === "scheduled" ? "bg-signal-tint text-signal" : "bg-status-waiting-bg text-status-waiting")}>
                    <span className="block font-semibold">{e.interview!.at.slice(11)}</span>
                    <span className="block truncate">{candidateById(e.candidateId).name}</span>
                  </button>
                ))}
              </li>
            );
          })}
        </ol>
      </section>

      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search interviews" placeholder="Search by student or role"
        chips={chipList} active={chips} onToggle={(k) => setChips((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]))}>
        <button type="button" onClick={exportCsv} className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export</button>
        <Button size="sm" className="h-10" onClick={() => setScheduling(true)}><Plus className="size-4" />Schedule interview</Button>
      </ToolbarBox>

      {shown.length ? (
        <ul className="space-y-3">
          {shown.map((e) => {
            const c = candidateById(e.candidateId);
            const i = e.interview!;
            const st = sOf(e);
            return (
              <li key={e.id} className={cn("rounded-lg border bg-card p-4 shadow-soft sm:p-5", st === "reschedule-requested" ? "border-status-waiting/50" : "border-card-border")}>
                <div className="flex flex-wrap items-start gap-4">
                  <InitialsAvatar name={c.name} className="size-12" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button type="button" className="font-semibold hover:underline" onClick={() => navigate(`/company/candidates?role=${e.opportunityId}&c=${e.id}`)}>{c.name}</button>
                      <Badge variant={STATUS[st].badge}>{STATUS[st].label}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{roleTitle(e.opportunityId)}</p>
                    <div className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
                      <span className="flex items-center gap-1.5"><CalendarClock className="size-4 text-muted-foreground" />{day(i.at)}, {i.at.slice(11)} ({i.duration ?? 45} min)</span>
                      <span className="flex items-center gap-1.5">{i.mode === "Video call" ? <Video className="size-4 text-muted-foreground" /> : <MapPin className="size-4 text-muted-foreground" />}{i.mode}{i.interviewer && ` · ${i.interviewer}`}</span>
                    </div>
                    {i.invitedAt && <p className="mt-1 text-xs text-muted-foreground">Invitation sent {fmtAt(i.invitedAt)}{i.remindedAt ? " · reminder sent today" : ""}</p>}
                    {st === "reschedule-requested" && i.requestNote && <p className="mt-2 rounded-md bg-status-waiting-bg px-3 py-2 text-sm text-status-waiting">{c.name.split(" ")[0]} asked for another time: {i.requestNote}</p>}
                    {st === "cancelled" && <p className="mt-2 text-sm text-muted-foreground">Cancelled: {i.cancelReason}</p>}
                  </div>
                  <MatchScore score={e.match} variant="pill" />
                </div>
                <div className="mt-4 border-t border-divider pt-3"><Actions e={e} open={setOpen} /></div>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-lg border border-card-border bg-card p-10 text-center shadow-soft">
          <p className="font-semibold">Nothing here</p>
          <p className="mt-1 text-sm text-muted-foreground">Schedule an interview with a shortlisted candidate.</p>
          <Button className="mt-4" onClick={() => setScheduling(true)}><Plus className="size-4" />Schedule interview</Button>
        </div>
      )}

      <SidePanel open={open?.kind === "details" && !!target} onOpenChange={(o) => !o && setOpen(null)}
        title="Interview details" subtitle={target ? `${candidateById(target.candidateId).name} · ${roleTitle(target.opportunityId)}` : ""}>
        {target && target.interview && <Details e={target} open={setOpen} />}
      </SidePanel>
      {open?.kind === "reschedule" && target && <RescheduleDialog e={target} onClose={() => setOpen(null)} />}
      {open?.kind === "cancel" && target && <CancelDialog e={target} onClose={() => setOpen(null)} />}
      {target && <RejectDialog entry={target} open={open?.kind === "reject"} onOpenChange={(o) => !o && setOpen(null)} />}
      {scheduling && <ScheduleNew onClose={() => setScheduling(false)} />}
    </div>
  );
}
