import React from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Eye, MapPin, Plus, Video } from "lucide-react";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { KpiCard } from "../../components/ui/KpiCard";
import { NextActions, WaitingTag, fmtAt, roleTitle, TZ } from "../../components/company/HiringActions";
import { COMPANY_ID, COMPANY_ROLES, candidateById, needsDecision, useHiring, type Entry } from "../../data/hiring";
import { OPPORTUNITIES, MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { getReplyHours } from "../../data/companyData";

// Company dashboard, owner's pick: the large "Needs your decision" card spanning two rows,
// six style A number cards, then two to-do lists (decide after interview, screen new
// applicants) with the coming interviews on the right.

// Owner's pick B: two cards side by side instead of long rows, so nothing sits empty.
function CandidateCard({ e }: { e: Entry }) {
  const navigate = useNavigate();
  const c = candidateById(e.candidateId);
  const open = () => navigate(`/company/candidates?tab=applicants&role=${e.opportunityId}&c=${e.id}`);
  const when = e.interview?.done
    ? `Interviewed ${new Date(e.interview.at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}${e.interview.interviewer ? ` · ${e.interview.interviewer}` : ""}`
    : `Applied ${new Date(e.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  return (
    <article className="flex flex-col gap-3 rounded-lg border border-card-border bg-card p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <button type="button" onClick={open} className="flex min-w-0 gap-3 text-left">
          <InitialsAvatar name={c.name} size="sm" className="size-10" />
          <span className="min-w-0"><span className="block font-semibold hover:underline">{c.name}</span><span className="block truncate text-sm text-muted-foreground">{roleTitle(e.opportunityId)}</span></span>
        </button>
        <MatchScore score={e.match} variant="pill" />
      </div>
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground"><span>{when}</span><WaitingTag e={e} /></p>
      <div className="flex flex-wrap gap-1.5">
        {[...c.skills].sort((x, y) => y.level - x.level).slice(0, 3).map((k) => <span key={k.name} className="rounded-sm bg-signal-tint px-1.5 py-0.5 text-xs text-signal">{k.name} {k.level}</span>)}
      </div>
      <div className="mt-auto flex items-center gap-2 border-t border-divider pt-3">
        <Button size="sm" variant="quiet" onClick={open}><Eye className="size-4" />Profile</Button>
        <span className="ml-auto"><NextActions e={e} /></span>
      </div>
    </article>
  );
}

function List({ title, link, to, items, empty }: { title: string; link: string; to: string; items: Entry[]; empty: string }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-semibold">{title}</h2><Link to={to} className="text-sm underline underline-offset-4">{link}</Link></div>
      {items.length ? (
        <div className="grid gap-4 md:grid-cols-2">{items.map((e) => <CandidateCard key={e.id} e={e} />)}</div>
      ) : <p className="rounded-lg border border-card-border bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{empty}</p>}
    </section>
  );
}

export function CompanyDashboard() {
  const navigate = useNavigate();
  const { entries } = useHiring();
  const mine = entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId));
  const decide = mine.filter(needsDecision).sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
  const screen = mine.filter((e) => e.stage === "Applied").sort((a, b) => b.match - a.match);
  const upcoming = mine.filter((e) => e.stage === "Interview" && e.interview && !e.interview.done).sort((a, b) => a.interview!.at.localeCompare(b.interview!.at));
  const roles = OPPORTUNITIES.filter((o) => COMPANY_ROLES.includes(o.id));
  const seats = roles.reduce((n, o) => n + o.seats, 0);
  const filled = mine.filter((e) => e.stage === "In Training" || e.offer?.accepted).length;
  const active = mine.filter((e) => e.stage !== "Rejected");
  const avg = active.length ? Math.round(active.reduce((n, e) => n + e.match, 0) / active.length) : 0;
  const closing = roles.filter((o) => { const d = daysBetween(MOCK_TODAY, o.deadline); return d >= 0 && d <= 7; });
  const thisWeek = mine.filter((e) => e.interview && daysBetween(MOCK_TODAY, e.interview.at.slice(0, 10)) >= -6 && daysBetween(MOCK_TODAY, e.interview.at.slice(0, 10)) <= 7).length;
  const newApplicants = mine.filter((e) => daysBetween(e.appliedAt, MOCK_TODAY) <= 6).length;
  const reply = getReplyHours(COMPANY_ID);

  return (
    <div className="space-y-8">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2">
        <section className="flex flex-col justify-between gap-4 rounded-lg border border-card-border bg-card p-5 shadow-soft lg:row-span-2">
          <div>
            <p className="text-sm text-muted-foreground">Needs your decision</p>
            <p className="mt-2 text-5xl font-bold tabular-nums">{decide.length + screen.length}</p>
            <p className="mt-2">{decide.length} interview{decide.length === 1 ? "" : "s"} done, {screen.length} new applicant{screen.length === 1 ? "" : "s"} to screen</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate("/company/pipeline")}>Review now<ArrowRight className="size-4" /></Button>
            <Button variant="secondary" onClick={() => navigate("/company/opportunities/create")}><Plus className="size-4" />Post a role</Button>
          </div>
        </section>
        <KpiCard label="Open roles" value={roles.length} hint={closing.length ? `${closing.length} closes this week` : "None closing soon"} onClick={() => navigate("/company/opportunities")} />
        <KpiCard label="Seats filled" value={`${filled} of ${seats}`} hint={`${seats - filled} still open`} />
        <KpiCard label="Average match" value={`${avg}%`} hint="Active candidates" onClick={() => navigate("/company/insights")} />
        <KpiCard label="New applicants" value={newApplicants} hint="In the last 7 days" onClick={() => navigate("/company/candidates")} />
        <KpiCard label="Interviews" value={thisWeek} accent={upcoming.length > 0} hint={upcoming[0] ? `Next: ${fmtAt(upcoming[0].interview!.at)}` : "None coming up"} onClick={() => navigate("/company/interviews")} />
        <KpiCard label="Average reply time" value={reply ? `${reply} h` : "–"} hint="Students see this on your profile" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <List title="Decide after interview" link="Pipeline" to="/company/pipeline" items={decide} empty="No interviews waiting for a decision." />
          <List title="New applicants to screen" link="Candidates" to="/company/candidates" items={screen.slice(0, 4)} empty="No new applicants." />
        </div>
        <section>
          <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-semibold">Coming up</h2><Link to="/company/interviews" className="text-sm underline underline-offset-4">Interviews</Link></div>
          <ol className="divide-y divide-divider rounded-lg border border-card-border bg-card shadow-soft">
            {upcoming.map((e) => {
              const c = candidateById(e.candidateId);
              return (
                <li key={e.id} className="flex gap-4 p-4">
                  <span className="w-16 shrink-0 text-sm"><span className="block font-bold">{new Date(e.interview!.at).toLocaleDateString("en-US", { weekday: "short", day: "numeric" })}</span><span className="tabular-nums text-muted-foreground">{e.interview!.at.slice(11)}</span></span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{c.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">{roleTitle(e.opportunityId)}</span>
                    <span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">{e.interview!.mode === "Online" ? <Video className="size-3.5" /> : <MapPin className="size-3.5" />}{e.interview!.mode}</span>
                  </span>
                </li>
              );
            })}
            {upcoming.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">No interviews coming up.</li>}
            <li className="p-3 text-center text-xs text-muted-foreground">Times in {TZ}</li>
          </ol>
        </section>
      </div>
    </div>
  );
}
