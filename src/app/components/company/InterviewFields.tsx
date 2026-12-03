import React from "react";
import { Link } from "react-router";
import { apiEnabled } from "../../api/client";
import { MOCK_TODAY } from "../../data/opportunityDetails";
import { MapPin, Video } from "lucide-react";
import { COMPANY_ADDRESS, useHiring, type InterviewMode } from "../../data/hiring";
import { TZ } from "./HiringActions";
import { cn } from "../../utils/cn";
const inDays = (n: number) => { const d = new Date(MOCK_TODAY + "T12:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// Shared interview fields for Schedule and Reschedule. The type is fixed to two values:
// Online (needs a meeting link) or On site (needs a place, the company address by default).
// Interviewers come from the company profile, never from a fixed list in the code.

export interface InterviewForm {
  date: string; time: string; duration: number; mode: InterviewMode;
  link: string; location: string; interviewer: string;
}
export const newInterviewForm = (p: Partial<InterviewForm> = {}): InterviewForm => ({
  date: inDays(3), time: "10:00", duration: 45, mode: "Online",
  link: apiEnabled ? "" : "https://meet.example.com/new-call", location: COMPANY_ADDRESS, interviewer: "", ...p,
});
export function formError(f: InterviewForm) {
  if (!f.interviewer) return "Choose an interviewer.";
  if (f.mode === "Online" && !/^https?:\/\/\S+$/.test(f.link)) return "Add a meeting link that starts with https://";
  if (f.mode === "On site" && !f.location.trim()) return "Add where the interview takes place.";
  return "";
}

const input = "h-10 w-full rounded-md border border-input bg-card px-3 text-sm";

export function InterviewFields({ f, onChange, showWhen = true }: { f: InterviewForm; onChange: (f: InterviewForm) => void; showWhen?: boolean }) {
  const { interviewers } = useHiring();
  const set = (p: Partial<InterviewForm>) => onChange({ ...f, ...p });
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {showWhen && <>
        <label className="space-y-1"><span className="font-medium">Date</span><input type="date" className={input} value={f.date} onChange={(e) => set({ date: e.target.value })} /></label>
        <label className="space-y-1"><span className="font-medium">Time ({TZ.split("/")[1]})</span><input type="time" className={input} value={f.time} onChange={(e) => set({ time: e.target.value })} /></label>
        <label className="space-y-1"><span className="font-medium">Duration</span>
          <select className={input} value={f.duration} onChange={(e) => set({ duration: Number(e.target.value) })}>{[30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></label>
      </>}
      <div className="space-y-1 sm:col-span-3">
        <span className="font-medium">Type</span>
        <div role="radiogroup" aria-label="Interview type" className="grid grid-cols-2 gap-2">
          {([["Online", Video], ["On site", MapPin]] as const).map(([m, I]) => (
            <button key={m} type="button" role="radio" aria-checked={f.mode === m} onClick={() => set({ mode: m })}
              className={cn("flex h-10 items-center justify-center gap-2 rounded-md border text-sm", f.mode === m ? "border-signal bg-signal-tint font-semibold text-signal" : "border-input hover:border-secondary-border-hover")}>
              <I className="size-4" aria-hidden="true" />{m}
            </button>
          ))}
        </div>
      </div>
      {f.mode === "Online"
        ? <label className="space-y-1 sm:col-span-3"><span className="font-medium">Meeting link</span><input className={input} value={f.link} onChange={(e) => set({ link: e.target.value })} placeholder="https://" /></label>
        : <label className="space-y-1 sm:col-span-3"><span className="font-medium">Place</span><input className={input} value={f.location} onChange={(e) => set({ location: e.target.value })} /></label>}
      <label className="space-y-1 sm:col-span-3"><span className="font-medium">Interviewer</span>
        {interviewers.length ? (
          <select className={input} value={f.interviewer} onChange={(e) => set({ interviewer: e.target.value })}>
            <option value="">Choose an interviewer</option>
            {interviewers.map((i) => <option key={i.name} value={i.name}>{i.name} · {i.title}</option>)}
          </select>
        ) : (
          <p className="rounded-md bg-muted px-3 py-2 text-sm">No interviewers yet. <Link to="/company/profile?edit=interviewers" className="underline underline-offset-2">Add them in your company profile</Link>.</p>
        )}
      </label>
    </div>
  );
}
