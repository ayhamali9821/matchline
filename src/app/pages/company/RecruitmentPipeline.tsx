import React, { useState } from "react";
import { useNavigate } from "react-router";
import { AlertTriangle, CalendarDays, Columns3, Download, List as ListIcon } from "lucide-react";
import { downloadCsv } from "../../utils/csv";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { PageTabs, ToolbarBox } from "../../components/ui/PageToolbar";
import { NextActions, WaitingTag, fmtAt, roleTitle } from "../../components/company/HiringActions";
import { COMPANY_ROLES, STAGES, candidateById, needsDecision, useHiring, waitingDays, type Entry, type Stage } from "../../data/hiring";
import { OPPORTUNITIES, MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";
import { getLimit } from "../../data/config";

// Pipeline: Board (the default, like the student's My activity) or List with the stage
// counts as a clickable bar (owner's pick C). Pipeline alerts come from plain rules.
// No drag and drop: every move goes through a decision button, so a post-interview
// rejection always opens the calibration dialog.

function alerts(entries: Entry[]) {
  const out: string[] = [];
  const limit = getLimit("interview.decision_days");
  const late = entries.filter((e) => needsDecision(e) && waitingDays(e) >= limit);
  if (late.length) out.push(`${late.length} interview${late.length === 1 ? " is" : "s are"} waiting ${limit} days or more for your decision. After that the Matchline team is told.`);
  for (const o of OPPORTUNITIES.filter((x) => COMPANY_ROLES.includes(x.id))) {
    const d = daysBetween(MOCK_TODAY, o.deadline);
    const filled = entries.filter((e) => e.opportunityId === o.id && (e.stage === "Matched" || e.stage === "In Training")).length;
    if (d >= 0 && d <= 3 && filled < o.seats) out.push(`${o.title} closes in ${d} day${d === 1 ? "" : "s"} with ${o.seats - filled} seat${o.seats - filled === 1 ? "" : "s"} still open.`);
  }
  return out;
}

function Card({ e, showRole }: { e: Entry; showRole: boolean }) {
  const navigate = useNavigate();
  const c = candidateById(e.candidateId);
  return (
    <div role="button" tabIndex={0} onClick={() => navigate(`/company/candidates?role=${e.opportunityId}&c=${e.id}`)} onKeyDown={(k) => k.key === "Enter" && navigate(`/company/candidates?role=${e.opportunityId}&c=${e.id}`)}
      className="cursor-pointer space-y-2 rounded-md border border-card-border bg-card p-3 text-left shadow-soft transition-colors hover:border-secondary-border-hover">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold">{c.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{showRole ? roleTitle(e.opportunityId) : c.university}</span>
        </span>
        <span className={cn("shrink-0 rounded-sm px-1.5 py-0.5 text-sm font-bold tabular-nums", e.match >= 70 ? "bg-signal-tint text-signal" : "bg-muted")}>{e.match}%</span>
      </div>
      {e.interview && e.stage === "Interview" && (
        <span className="flex items-center gap-1 rounded bg-signal-tint px-2 py-1 text-xs font-medium text-signal"><CalendarDays className="size-3.5" />{e.interview.done ? "Done " : ""}{fmtAt(e.interview.at)}</span>
      )}
      <WaitingTag e={e} />
      {(e.stage === "Applied" || e.stage === "Shortlisted" || needsDecision(e) || (e.stage === "In Training" && !e.trainingEnded)) && <div className="border-t border-divider pt-2"><NextActions e={e} /></div>}
    </div>
  );
}

export function RecruitmentPipeline() {
  const { entries } = useHiring();
  const [role, setRole] = useState<string>(() => { const r = new URLSearchParams(window.location.search).get("role"); return r && COMPANY_ROLES.includes(r) ? r : "all"; });
  const [search, setSearch] = useState("");
  const [view, setViewState] = useState<"board" | "list">(() => { try { return localStorage.getItem("matchline-pipeline-view") === "list" ? "list" : "board"; } catch { return "board"; } });
  const setView = (v: "board" | "list") => { setViewState(v); try { localStorage.setItem("matchline-pipeline-view", v); } catch { /* storage blocked */ } };
  const [stage, setStage] = useState<Stage>("Interview");

  const mine = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && (role === "all" || e.opportunityId === role));
  const q = search.trim().toLowerCase();
  const open = mine.filter((e) => e.stage !== "Rejected" && (!q || candidateById(e.candidateId).name.toLowerCase().includes(q)));
  const closed = mine.filter((e) => e.stage === "Rejected");
  const al = alerts(entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId)));
  const tabs = [{ id: "all", label: "All roles", count: entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId) && e.stage !== "Rejected").length },
    ...COMPANY_ROLES.map((id) => ({ id, label: roleTitle(id), count: entries.filter((e) => e.opportunityId === id && e.stage !== "Rejected").length }))];

  return (
    <div className="space-y-5">
      <PageTabs label="Roles" tabs={tabs} value={role} onChange={setRole} />
      {al.length > 0 && (
        <div role="status" className="space-y-1 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-4" />Pipeline alert</p>
          {al.map((a) => <p key={a} className="pl-6">{a}</p>)}
        </div>
      )}
      <ToolbarBox search={search} onSearch={setSearch} searchLabel="Search the pipeline" placeholder="Search by student name">
        <button type="button" onClick={() => downloadCsv(`pipeline-${MOCK_TODAY}.csv`, ["Student", "University", "Role", "Stage", "Match %", "Applied", "Last update", "Interview", "Waiting days"],
          mine.map((e) => { const c = candidateById(e.candidateId); return [c.name, c.university, roleTitle(e.opportunityId), e.stage, e.match, e.appliedAt, e.updatedAt, e.interview?.at.replace("T", " "), needsDecision(e) || e.stage === "Applied" ? waitingDays(e) : ""]; }))}
          className="inline-flex h-10 items-center gap-1.5 rounded-md px-3 text-sm hover:bg-quiet-hover"><Download className="size-4" />Export</button>
        <div role="group" aria-label="View" className="inline-flex rounded-md border border-input p-0.5">
          {([["board", "Board", Columns3], ["list", "List", ListIcon]] as const).map(([v, l, I]) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-sm px-2.5 text-sm", view === v ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:bg-quiet-hover")}>
              <I className="size-4" />{l}
            </button>
          ))}
        </div>
      </ToolbarBox>

      {view === "board" ? (
        <div className="grid gap-3 lg:grid-cols-5">
          {STAGES.map((st) => {
            const col = open.filter((e) => e.stage === st).sort((a, b) => b.match - a.match);
            return (
              <section key={st} aria-label={st} className="flex min-w-0 flex-col gap-2">
                <h3 className="flex items-center justify-between px-1 text-sm font-semibold"><span className={cn(st === "Interview" && col.some(needsDecision) && "text-signal")}>{st}</span><span className="tabular-nums text-muted-foreground">{col.length}</span></h3>
                <div className="min-h-40 flex-1 space-y-2 rounded-lg bg-muted p-2">
                  {col.map((e) => <Card key={e.id} e={e} showRole={role === "all"} />)}
                  {col.length === 0 && <p className="px-2 py-6 text-center text-xs text-muted-foreground">No one here</p>}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-5 overflow-hidden rounded-lg border border-panel-border bg-panel shadow-soft">
            {STAGES.map((st) => {
              const n = open.filter((e) => e.stage === st).length;
              const on = stage === st;
              return (
                <button key={st} type="button" aria-pressed={on} onClick={() => setStage(st)} className={cn("border-r border-divider p-4 text-left last:border-0", on && "bg-signal-tint")}>
                  <span className={cn("block text-sm", on ? "font-semibold text-signal" : "text-muted-foreground")}>{st}</span>
                  <span className="block text-3xl font-bold tabular-nums">{n}</span>
                  <span className="mt-2 block h-1.5 rounded-full bg-muted"><span className={cn("block h-full rounded-full", on ? "bg-signal" : "bg-foreground")} style={{ width: `${open.length ? (n / open.length) * 100 : 0}%` }} /></span>
                </button>
              );
            })}
          </div>
          <ul className="space-y-3">
            {open.filter((e) => e.stage === stage).map((e) => {
              const c = candidateById(e.candidateId);
              return (
                <li key={e.id} className="flex flex-wrap items-center gap-4 rounded-lg border border-card-border bg-card p-4 shadow-soft">
                  <InitialsAvatar name={c.name} size="sm" className="size-10" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="block text-sm text-muted-foreground">{roleTitle(e.opportunityId)}{e.interview ? ` · Interview ${fmtAt(e.interview.at)}` : ""}</span>
                    <WaitingTag e={e} />
                  </span>
                  <MatchScore score={e.match} variant="pill" />
                  <NextActions e={e} />
                </li>
              );
            })}
            {open.filter((e) => e.stage === stage).length === 0 && <li className="rounded-lg border border-card-border bg-card p-8 text-center text-sm text-muted-foreground shadow-soft">No one in {stage}.</li>}
          </ul>
        </>
      )}
      {closed.length > 0 && <p className="text-center text-sm text-muted-foreground">{closed.length} closed (not a fit or rejected after interview). Open Candidates and choose "Show rejected" to see them.</p>}
    </div>
  );
}
