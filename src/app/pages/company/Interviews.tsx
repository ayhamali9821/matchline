import React, { useState } from "react";
import { useNavigate } from "react-router";
import { ChevronLeft, ChevronRight, MapPin, Video } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { PageTabs } from "../../components/ui/PageToolbar";
import { NextActions, WaitingTag, fmtAt, roleTitle, TZ } from "../../components/company/HiringActions";
import { COMPANY_ROLES, candidateById, markInterviewDone, needsDecision, useHiring, type Entry } from "../../data/hiring";
import { MOCK_TODAY } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";

// Interviews: a week calendar (same idea as the student's "This week"), then the list.
// Finished interviews show the decision buttons; Reject opens the calibration dialog.

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function weekOf(offset: number) {
  // On a Sunday the useful week is the one starting tomorrow.
  const t = new Date(MOCK_TODAY + "T00:00"); if (t.getDay() === 0) t.setDate(t.getDate() + 1);
  const monday = new Date(t); monday.setDate(t.getDate() - ((t.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
}

function Item({ e }: { e: Entry }) {
  const navigate = useNavigate();
  const c = candidateById(e.candidateId);
  const past = e.interview!.at.slice(0, 10) < MOCK_TODAY;
  return (
    <li className="flex flex-wrap items-center gap-4 rounded-lg border border-card-border bg-card p-4 shadow-soft">
      <span className="w-24 shrink-0 text-sm"><span className="block font-bold">{new Date(e.interview!.at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span><span className="block tabular-nums text-muted-foreground">{e.interview!.at.slice(11)}</span></span>
      <InitialsAvatar name={c.name} size="sm" className="size-10" />
      <button type="button" onClick={() => navigate(`/company/candidates?role=${e.opportunityId}&c=${e.id}`)} className="min-w-0 flex-1 text-left">
        <span className="block font-semibold hover:underline">{c.name}</span>
        <span className="block truncate text-sm text-muted-foreground">{roleTitle(e.opportunityId)}</span>
        <span className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">{e.interview!.mode === "Video call" ? <Video className="size-3.5" /> : <MapPin className="size-3.5" />}{e.interview!.mode}</span>
      </button>
      <MatchScore score={e.match} variant="pill" />
      {e.interview!.done ? (
        <span className="flex flex-col items-end gap-1"><Badge variant="status-positive">Completed</Badge><WaitingTag e={e} /></span>
      ) : <Badge variant="status-progress">Scheduled</Badge>}
      {e.interview!.done ? <NextActions e={e} /> : past ? <Button size="sm" variant="secondary" onClick={() => markInterviewDone(e.id)}>Mark as done</Button> : null}
    </li>
  );
}

export function CompanyInterviews() {
  const { entries } = useHiring();
  const [tab, setTab] = useState<"upcoming" | "decide" | "all">("upcoming");
  const [week, setWeek] = useState(0);
  const withInt = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && e.interview && e.stage !== "Rejected").sort((a, b) => a.interview!.at.localeCompare(b.interview!.at));
  const upcoming = withInt.filter((e) => !e.interview!.done);
  const decide = withInt.filter(needsDecision);
  const shown = tab === "upcoming" ? upcoming : tab === "decide" ? decide : withInt;
  const days = weekOf(week);

  return (
    <div className="space-y-5">
      <PageTabs label="Interviews" value={tab} onChange={setTab}
        tabs={[{ id: "upcoming", label: "Upcoming", count: upcoming.length }, { id: "decide", label: "Needs a decision", count: decide.length }, { id: "all", label: "All", count: withInt.length }]} />

      <section aria-label="Week" className="rounded-lg border border-panel-border bg-panel shadow-soft">
        <div className="flex items-center justify-between border-b border-divider px-4 py-2.5">
          <span className="text-sm font-semibold">{days[0].toLocaleDateString("en-US", { month: "short", day: "numeric" })} to {days[6].toLocaleDateString("en-US", { month: "short", day: "numeric" })} <span className="font-normal text-muted-foreground">· times in {TZ}</span></span>
          <span className="flex gap-1">
            <Button size="sm" variant="quiet" aria-label="Previous week" onClick={() => setWeek((w) => w - 1)}><ChevronLeft className="size-4" /></Button>
            <Button size="sm" variant="quiet" onClick={() => setWeek(0)}>This week</Button>
            <Button size="sm" variant="quiet" aria-label="Next week" onClick={() => setWeek((w) => w + 1)}><ChevronRight className="size-4" /></Button>
          </span>
        </div>
        <ol className="grid grid-cols-7 divide-x divide-divider">
          {days.map((d) => {
            const k = iso(d);
            const ev = withInt.filter((e) => e.interview!.at.startsWith(k));
            const today = k === MOCK_TODAY;
            return (
              <li key={k} className={cn("min-h-28 p-2.5", today && "bg-signal-tint/50")}>
                <span className="block text-xs text-muted-foreground">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                <span className={cn("block text-lg font-semibold tabular-nums", today && "text-signal")}>{d.getDate()}</span>
                {ev.map((e) => (
                  <span key={e.id} className={cn("mt-1.5 block rounded-md px-2 py-1 text-xs", e.interview!.done ? "bg-muted" : "bg-signal-tint text-signal")}>
                    <span className="block font-semibold">{e.interview!.at.slice(11)}</span>
                    <span className="block truncate">{candidateById(e.candidateId).name}</span>
                  </span>
                ))}
              </li>
            );
          })}
        </ol>
      </section>

      {shown.length ? <ul className="space-y-3">{shown.map((e) => <Item key={e.id} e={e} />)}</ul>
        : <p className="rounded-lg border border-card-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">Nothing here. Invite shortlisted candidates from Candidates or Pipeline.</p>}
      <p className="text-center text-xs text-muted-foreground">Rejecting after an interview asks for a quick reason with no writing. It takes a few seconds.</p>
    </div>
  );
}
// fmtAt is re-exported for callers that used it from this module before.
export { fmtAt };
