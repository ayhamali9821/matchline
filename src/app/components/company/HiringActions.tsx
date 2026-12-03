import React, { useState } from "react";
import { Check, Clock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { CenterDialog } from "../ui/SidePanel";
import { RejectDialog } from "./RejectDialog";
import { DecisionDialog } from "./DecisionDialog";
import { reportOfferWithdrawn } from "../../data/admin";
import { InterviewFields, formError, newInterviewForm } from "./InterviewFields";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { COMPANY_ID, COMPANY_NAME, apiMode, endTraining, withdrawOffer, candidateById, moveTo, needsDecision, scheduleInterview, waitingDays, type Entry } from "../../data/hiring";

export const roleTitle = (id: string) => OPPORTUNITIES.find((o) => o.id === id)?.title ?? "Role";
export const fmtAt = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
export const TZ = "Asia/Amman";

/** "Waiting for your decision for N days" counter. */
export function WaitingTag({ e }: { e: Entry }) {
  const d = waitingDays(e);
  if (!needsDecision(e) && e.stage !== "Applied") return null;
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs ${d >= 3 ? "font-medium text-status-waiting" : "text-muted-foreground"}`}>
      <Clock className="size-3.5" aria-hidden="true" />
      {d <= 0 ? "Waiting since today" : `Waiting ${d} day${d === 1 ? "" : "s"}`}
    </span>
  );
}

function ScheduleDialog({ entry, open, onOpenChange }: { entry: Entry; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [f, setF] = useState(newInterviewForm());
  const [err, setErr] = useState("");
  const c = candidateById(entry.candidateId);
  const send = () => {
    const x = formError(f); if (x) return setErr(x);
    scheduleInterview(entry.id, `${f.date}T${f.time}`, f.mode, { duration: f.duration, interviewer: f.interviewer, link: f.mode === "Online" ? f.link : undefined, location: f.mode === "On site" ? f.location : undefined });
    onOpenChange(false); toast.success(`Invitation sent to ${c.name}`);
  };
  return (
    <CenterDialog open={open} onOpenChange={onOpenChange} title={`Invite ${c.name} to interview`} width="max-w-xl"
      footer={<><Button variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button onClick={send}>Send invitation</Button></>}>
      <InterviewFields f={f} onChange={(n) => { setF(n); setErr(""); }} />
      <p className="mt-3 text-muted-foreground">{roleTitle(entry.opportunityId)}. The student can accept or ask for another time.</p>
      {err && <p role="alert" className="mt-2 text-status-negative">{err}</p>}
    </CenterDialog>
  );
}

/** The next action for an entry, by stage. Used on the dashboard, Candidates and Pipeline. */
export function NextActions({ e, size = "sm" }: { e: Entry; size?: "sm" | "md" }) {
  const [reject, setReject] = useState(false);
  const [schedule, setSchedule] = useState(false);
  const [decide, setDecide] = useState<"offer" | "not-selected" | null>(null);
  const [pull, setPull] = useState(false), [pullWhy, setPullWhy] = useState(""), [ending, setEnding] = useState(false);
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
    <Button size={size} variant="secondary" onClick={stop(() => setDecide("not-selected"))}>Not selected</Button>
    <Button size={size} onClick={stop(() => setDecide("offer"))}><Check className="size-4" />Send offer</Button>
  </>;
  else if (e.stage === "Interview") buttons = <span className="text-sm text-muted-foreground">Interview {fmtAt(e.interview!.at)}</span>;
  else if (e.stage === "Matched") buttons = <><span className="text-sm text-muted-foreground">Offer sent, waiting for the student</span><Button size={size} variant="quiet" onClick={stop(() => setPull(true))}>Withdraw offer</Button></>;
  else if (e.stage === "In Training" && e.trainingEnded) buttons = <span className="text-sm text-muted-foreground">Training {e.trainingEnded === "completed" ? "completed" : "ended early"}{!e.trainingReviewed && " · review due"}</span>;
  else if (e.stage === "In Training" && apiMode()) buttons = <><span className="text-sm text-muted-foreground">In training</span><Button size={size} variant="secondary" onClick={stop(() => setEnding(true))}>End training</Button></>;
  else if (e.stage === "In Training") buttons = <><span className="text-sm text-muted-foreground">In training</span><Button size={size} variant="quiet" onClick={stop(() => setPull(true))}>End or withdraw</Button></>;
  return (
    <span className="flex flex-wrap items-center justify-end gap-2" onClick={(ev) => ev.stopPropagation()}>
      {buttons}
      <RejectDialog entry={e} open={reject} onOpenChange={setReject} />
      {pull && <CenterDialog open onOpenChange={(o) => !o && setPull(false)} title={`Withdraw ${c.name}'s offer?`}
        footer={<><Button variant="quiet" onClick={() => setPull(false)}>Keep the offer</Button><Button variant="danger" disabled={pullWhy.trim().length < 10} onClick={() => {
          if (e.stage === "In Training") reportOfferWithdrawn(COMPANY_ID, COMPANY_NAME, c.name, e.candidateId, roleTitle(e.opportunityId), pullWhy.trim());
          withdrawOffer(e.id, pullWhy.trim()); setPull(false); toast(e.stage === "In Training" ? "Withdrawn. The Matchline team was told automatically." : "Offer withdrawn. The student was told."); }}>Withdraw</Button></>}>
        <div className="space-y-3">{e.stage === "In Training" && <p className="rounded-md bg-status-negative-bg p-3 text-sm text-status-negative">{c.name} accepted this offer and may have turned down others. Withdrawing goes to the Matchline team automatically and shows on your company record.</p>}
          <textarea value={pullWhy} onChange={(ev) => setPullWhy(ev.target.value)} rows={3} aria-label="Reason" placeholder="Reason (required, the student sees it)" className="w-full rounded-md border border-input bg-card p-2.5 text-sm" /></div>
      </CenterDialog>}
      {ending && <CenterDialog open onOpenChange={(o) => !o && setEnding(false)} title={`End ${c.name}'s training?`}
        footer={<><Button variant="quiet" onClick={() => setEnding(false)}>Not yet</Button>
          <Button variant="secondary" onClick={() => { endTraining(e.id, false); setEnding(false); toast("Training ended early. Write the training review next."); }}>Ended early</Button>
          <Button onClick={() => { endTraining(e.id, true); setEnding(false); toast.success("Training completed. Write the training review next."); }}><Check className="size-4" />Completed</Button></>}>
        <p className="text-sm">Did {c.name} finish the training? Either way, you then have a few days to write a short training review. {c.name} sees it.</p>
      </CenterDialog>}
      {decide && <DecisionDialog entry={e} open initial={decide} onOpenChange={(o) => !o && setDecide(null)} />}
      {schedule && <ScheduleDialog entry={e} open={schedule} onOpenChange={setSchedule} />}
    </span>
  );
}
