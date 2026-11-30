import { companyReplyStatus, useAdmin } from "../../data/admin";
import { toast } from "sonner";
import React from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Eye, MapPin, MessageCircle, Plus, Video } from "lucide-react";
import { Button } from "../../components/ui/button";
import { MatchScore } from "../../components/ui/MatchScore";
import { InitialsAvatar } from "../../components/ui/InitialsAvatar";
import { KpiCard } from "../../components/ui/KpiCard";
import { NextActions, WaitingTag, fmtAt, roleTitle, TZ } from "../../components/company/HiringActions";
import { COMPANY_ID, COMPANY_ROLES, candidateById, needsDecision, openQuestions, useHiring, type Entry } from "../../data/hiring";
import { OPPORTUNITIES, MOCK_TODAY, daysBetween } from "../../data/opportunityDetails";
import { getReplyHours } from "../../data/companyData";

// Company dashboard, owner's pick: the large "Needs your decision" card spanning two rows,
// six style A number cards, then two to-do lists (decide after interview, screen new
// applicants) with the coming interviews on the right.

// Row layout, owner's pick A: name and role | one line with the waiting days and what
// happened (cut at the end if it does not fit) | a large match score | the decision buttons.
function Row({ e }: { e: Entry }) {
  const navigate = useNavigate();
  const c = candidateById(e.candidateId);
  const open = () => navigate(`/company/candidates?tab=applicants&role=${e.opportunityId}&c=${e.id}`);
  const when = e.interview?.done
    ? `Interviewed ${new Date(e.interview.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}${e.interview.interviewer ? ` · ${e.interview.interviewer}` : ""}`
    : `Applied ${new Date(e.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 lg:flex-nowrap">
      <button type="button" onClick={open} className="flex w-56 shrink-0 items-center gap-3 text-left">
        <InitialsAvatar name={c.name} size="sm" className="size-10 shrink-0" />
        <span className="min-w-0">
          <span className="block truncate font-semibold hover:underline">{c.name}</span>
          <span className="block truncate text-sm text-muted-foreground">{roleTitle(e.opportunityId)}</span>
        </span>
      </button>
      <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted-foreground">
        <WaitingTag e={e} />
        <span className="truncate" title={when}>· {when}</span>
      </span>
      <span className="w-16 shrink-0 text-center">
        <span className="block text-2xl font-bold leading-none tabular-nums">{e.match}%</span>
        <span className="text-xs text-muted-foreground">match</span>
      </span>
      <span className="shrink-0"><NextActions e={e} /></span>
    </li>
  );
}

function List({ title, link, to, items, empty }: { title: string; link: string; to: string; items: Entry[]; empty: string }) {
  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between"><h2 className="text-xl font-semibold">{title}</h2><Link to={to} className="text-sm underline underline-offset-4">{link}</Link></div>
      {items.length ? (
        <ul className="divide-y divide-divider rounded-lg border border-card-border bg-card shadow-soft">{items.map((e) => <Row key={e.id} e={e} />)}</ul>
      ) : <p className="rounded-lg border border-card-border bg-card p-6 text-center text-sm text-muted-foreground shadow-soft">{empty}</p>}
    </section>
  );
}

export function CompanyDashboard() {
  const navigate = useNavigate();
  const { entries } = useHiring();
  const admin = useAdmin();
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

  const toConfirm = admin.statusRequests.filter((r) => r.companyId === COMPANY_ID && r.status === "Pending" && r.companyReply === "Waiting");

  return (
    <div className="space-y-8">
      {toConfirm.map((r) => (
        <section key={r.id} role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-status-waiting/40 bg-status-waiting-bg px-4 py-3 text-sm text-status-waiting">
          <span className="min-w-0 flex-1"><b>Please confirm:</b> {r.student} asks to change their status from {r.current} to {r.requested} ({r.role}). The Matchline team decides; if you don't answer in 3 days, they decide without you.</span>
          <Button size="sm" variant="secondary" onClick={() => { companyReplyStatus(r.id, "Denied"); toast("Sent: not correct"); }}>Not correct</Button>
          <Button size="sm" onClick={() => { companyReplyStatus(r.id, "Confirmed"); toast.success("Confirmed"); }}>Confirm</Button>
        </section>
      ))}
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
                    <span className="flex items-center gap-2 font-semibold">{c.name}
                      {openQuestions(e) > 0 && <Link to="/company/interviews" className="inline-flex items-center gap-1 rounded-sm bg-signal px-1.5 text-[11px] font-semibold text-on-signal"><MessageCircle className="size-3" />{openQuestions(e)} question{openQuestions(e) === 1 ? "" : "s"}</Link>}
                    </span>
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
