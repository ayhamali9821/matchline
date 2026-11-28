import React, { useState } from "react";
import { Check, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { RejectDialog } from "./RejectDialog";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { candidateById, moveTo, needsDecision, scheduleInterview, sendOffer, waitingDays, type Entry } from "../../data/hiring";

export const roleTitle = (id: string) => OPPORTUNITIES.find((o) => o.id === id)?.title ?? "Role";
export const fmtAt = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const TZ = "Asia/Amman";

/** "Waiting for your decision for N days" counter. */
export function WaitingTag({ e }: { e: Entry }) {
  const d = waitingDays(e);
  if (!needsDecision(e) && e.stage !== "Applied") return null;
  return (
    <span className={`inline-flex items-center gap-1 text-xs ${d >= 3 ? "font-medium text-status-waiting" : "text-muted-foreground"}`}>
      <Clock className="size-3.5" aria-hidden="true" />
      {d <= 0 ? "Waiting since today" : `Waiting ${d} day${d === 1 ? "" : "s"}`}
    </span>
  );
}

function ScheduleDialog({ entry, open, onOpenChange }: { entry: Entry; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [date, setDate] = useState("2026-05-20");
  const [time, setTime] = useState("10:00");
  const [mode, setMode] = useState("Video call");
  const c = candidateById(entry.candidateId);
  const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";
  return (
    <CenterDialog open={open} onOpenChange={onOpenChange} title={`Invite ${c.name} to interview`}
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button onClick={() => { scheduleInterview(entry.id, `${date}T${time}`, mode); onOpenChange(false); toast.success(`Invitation sent to ${c.name}`); }}>Send invitation</Button></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span className="font-medium">Date</span><input type="date" className={input} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="space-y-1"><span className="font-medium">Time ({TZ})</span><input type="time" className={input} value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label className="space-y-1 sm:col-span-2"><span className="font-medium">Where</span>
          <select className={input} value={mode} onChange={(e) => setMode(e.target.value)}><option>Video call</option><option>Room 301</option><option>Phone</option></select>
        </label>
      </div>
      <p className="mt-3 text-muted-foreground">{roleTitle(entry.opportunityId)}. The student can accept or ask for another time.</p>
    </CenterDialog>
  );
}

/** The next action for an entry, by stage. Used on the dashboard, Candidates and Pipeline. */
export function NextActions({ e, size = "sm" }: { e: Entry; size?: "sm" | "md" }) {
  const [reject, setReject] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const c = candidateById(e.candidateId);
  const stop = (fn: () => void) => (ev: React.MouseEvent) => { ev.stopPropagation(); fn(); };
  let buttons: React.ReactNode = null;
  if (e.stage === "Applied") buttons = <>
    <Button size={size} variant="secondary" onClick={stop(() => setReject(true))}>Not a fit</Button>
    <Button size={size} onClick={stop(() => { moveTo(e.id, "Shortlisted"); toast.success(`${c.name} shortlisted`); })}>Shortlist</Button>
  </>;
  else if (e.stage === "Shortlisted") buttons = <>
    <Button size={size} variant="secondary" onClick={stop(() => setReject(true))}>Not a fit</Button>
    <Button size={size} onClick={stop(() => setSchedule(true))}>Invite to interview</Button>
  </>;
  else if (e.stage === "Interview" && e.interview?.done) buttons = <>
    <Button size={size} variant="secondary" onClick={stop(() => setReject(true))}>Reject</Button>
    <Button size={size} onClick={stop(() => { sendOffer(e.id); toast.success(`Offer sent to ${c.name}. They move to Matched until they accept.`); })}><Check className="size-4" />Send offer</Button>
  </>;
  else if (e.stage === "Interview") buttons = <span className="text-sm text-muted-foreground">Interview {fmtAt(e.interview!.at)}</span>;
  else if (e.stage === "Matched") buttons = <span className="text-sm text-muted-foreground">Offer sent, waiting for the student</span>;
  else if (e.stage === "In Training") buttons = <span className="text-sm text-muted-foreground">In training</span>;
  return (
    <span className="flex flex-wrap items-center justify-end gap-2" onClick={(ev) => ev.stopPropagation()}>
      {buttons}
      <RejectDialog entry={e} open={reject} onOpenChange={setReject} />
      {schedule && <ScheduleDialog entry={e} open={schedule} onOpenChange={setSchedule} />}
    </span>
  );
}
