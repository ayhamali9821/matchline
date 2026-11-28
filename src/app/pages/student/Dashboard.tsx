import React, { useState } from "react";
import { CenterDialog } from "../../components/ui/SidePanel";
import { demoStudentStrength } from "../../data/profileStrength";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Check } from "lucide-react";
import { Button } from "../../components/ui/button";
import { MOCK_STUDENTS } from "../../data/mockData";
import { OPPORTUNITIES, MOCK_TODAY } from "../../data/opportunityDetails";
import { cn } from "../../utils/cn";
import { OpportunityCard } from "./opportunities/OpportunityCard";

// Student dashboard, owner's pick option 2 "Your path" (plan stage 7):
// journey stepper with the next step, a 7-day week strip, then new matches as D5 cards.

const PATH = [
  { label: "Profile", sub: "Done" },
  { label: "Applied", sub: "6 roles" },
  { label: "Interview", sub: "Stellar Cloud, Mon" },
  { label: "Offer", sub: "" },
  { label: "Training", sub: "" },
];
const CURRENT = 2;

type Event = { day: string; kind: string; what: string; to: string; urgent?: boolean };
const EVENTS: Event[] = [
  { day: "2026-05-18", kind: "Interview", what: "Stellar Cloud 10:00", to: "/student/my-activity?tab=applications", urgent: true },
  { day: "2026-05-19", kind: "Reply by", what: "DataPulse invite", to: "/student/my-activity?tab=invitations", urgent: true },
  { day: "2026-05-20", kind: "Deadline", what: "Product Design Training", to: "/student/opportunities?opportunity=o4" },
  { day: "2026-05-22", kind: "Interview", what: "Stellar Cloud 11:30", to: "/student/my-activity?tab=applications" },
];

function weekFrom(iso: string) {
  const d = new Date(iso + "T00:00");
  const monday = new Date(d);
  monday.setDate(d.getDate() + ((8 - d.getDay()) % 7 || 7)); // the coming Monday
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(monday);
    x.setDate(monday.getDate() + i);
    return x;
  });
}
const isoOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function StudentDashboard() {
  const navigate = useNavigate();
  const student = MOCK_STUDENTS[0];
  const [saved, setSaved] = useState<string[]>([]);
  const week = weekFrom(MOCK_TODAY);
  const strength = demoStudentStrength();
  const next = strength.steps[0];
  const [how, setHow] = useState(false);
  const missingSql = OPPORTUNITIES.filter((o) => o.matchDetails.missing.includes("SQL")).length;
  const matches = [...OPPORTUNITIES].sort((a, b) => b.matchScore - a.matchScore).slice(0, 3);

  return (
    <div className="space-y-8">

      {/* Your path */}
      <section className="rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6" aria-labelledby="path-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="path-title" className="text-xl font-semibold">Your path to an internship</h2>
          <span className="shrink-0 text-sm text-muted-foreground">Step {CURRENT + 1} of {PATH.length}</span>
        </div>
        <ol className="mt-6 grid grid-cols-5">
          {PATH.map((p, i) => {
            const done = i < CURRENT, now = i === CURRENT;
            return (
              <li key={p.label} className="relative flex flex-col items-center text-center" aria-current={now ? "step" : undefined}>
                {i > 0 && <span aria-hidden="true" className={cn("absolute right-1/2 top-3.5 h-0.5 w-full", i <= CURRENT ? "bg-foreground" : "bg-divider")} />}
                <span className={cn(
                  "relative z-10 grid size-7 place-items-center rounded-full border-2",
                  done ? "border-foreground bg-foreground text-background" : now ? "border-signal bg-signal ring-4 ring-signal-tint" : "border-divider bg-card"
                )}>
                  {done && <Check className="size-3.5" aria-hidden="true" />}
                </span>
                <span className={cn("mt-2 text-xs sm:text-sm", now ? "font-semibold" : "font-medium")}>{p.label}</span>
                {p.sub && <span className="hidden text-xs text-muted-foreground sm:block">{p.sub}</span>}
              </li>
            );
          })}
        </ol>
        <div className="mt-6 flex flex-col gap-3 rounded-md bg-muted p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm"><span className="font-semibold">Next:</span> prepare for your Stellar Cloud interview on Monday at 10:00.</p>
          <Button className="shrink-0" onClick={() => navigate("/student/my-activity?tab=applications")}>See interview details<ArrowRight className="size-4" /></Button>
        </div>
      </section>

      {/* Profile strength: the one step that raises the most matches */}
      <section aria-labelledby="profile-title" className="grid gap-4 rounded-lg border border-card-border bg-card p-5 shadow-soft sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-6 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="relative grid size-16 shrink-0 place-items-center">
            <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden="true">
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--muted)" strokeWidth="4" />
              <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--signal)" strokeWidth="4" strokeLinecap="round" pathLength={100} strokeDasharray={`${strength.score} 100`} />
            </svg>
            <span className="text-sm font-bold tabular-nums">{strength.score}%</span>
          </div>
          <h2 id="profile-title" className="text-lg font-semibold sm:hidden">Your profile</h2>
        </div>
        <div className="min-w-0">
          <h2 className="hidden text-lg font-semibold sm:block">Your profile is {strength.score}% complete</h2>
          <p className="text-sm text-muted-foreground">
            {next ? <><span className="font-medium text-foreground">Next: {next.next}.</span> Worth up to {Math.round(next.weight * (1 - next.earned))} points.{next.key === "skills" && ` SQL is a good one: it is missing in ${missingSql} of your ${OPPORTUNITIES.length} matching roles.`}</> : "Your profile is complete."}
            {" "}<button type="button" onClick={() => setHow(true)} className="underline underline-offset-2">How is this calculated?</button>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate("/student/profile?preview=company")}>See it as a company</Button>
          {next && <Button onClick={() => navigate(next.to)}>{next.key === "skills" ? "Add skills" : "Complete it"}</Button>}
        </div>
      </section>

      {/* This week */}
      <section aria-labelledby="week-title">
        <h2 id="week-title" className="mb-3 text-xl font-semibold">This week</h2>
        <div className="overflow-x-auto rounded-lg border border-card-border bg-card shadow-soft">
          <ol className="grid min-w-[44rem] grid-cols-7 divide-x divide-divider">
            {week.map((d) => {
              const iso = isoOf(d);
              const ev = EVENTS.filter((e) => e.day === iso);
              return (
                <li key={iso} className="min-h-28 p-3">
                  <span className="block text-xs text-muted-foreground">{d.toLocaleDateString("en-US", { weekday: "short" })}</span>
                  <span className="block text-lg font-semibold tabular-nums">{d.getDate()}</span>
                  {ev.map((e) => (
                    <Link key={e.what} to={e.to} className={cn("mt-2 block rounded-md px-2 py-1.5 text-xs hover:ring-1 hover:ring-signal", e.urgent ? "bg-signal-tint text-signal" : "bg-muted")}>
                      <span className="block font-semibold">{e.kind}</span>
                      <span className="block">{e.what}</span>
                    </Link>
                  ))}
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* New matches */}
      <section aria-labelledby="matches-title">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <h2 id="matches-title" className="text-xl font-semibold">Best matches for you</h2>
          <Link to="/student/opportunities" className="text-sm font-medium underline underline-offset-4">See all {OPPORTUNITIES.length}</Link>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {matches.map((o) => (
            <OpportunityCard
              key={o.id} opp={o} saved={saved.includes(o.id)} applied={false}
              onSave={() => setSaved((p) => (p.includes(o.id) ? p.filter((x) => x !== o.id) : [...p, o.id]))}
              onOpen={() => navigate(`/student/opportunities?opportunity=${o.id}`)}
            />
          ))}
        </div>
      </section>
      <CenterDialog open={how} onOpenChange={setHow} title="How profile strength works" width="max-w-lg">
        <p className="text-muted-foreground">It shows how complete your profile is, not how good a match you are. Interviews never lower it.</p>
        <ul className="mt-3 space-y-2">
          {strength.parts.map((x) => (
            <li key={x.key}>
              <div className="flex justify-between"><span className="font-medium">{x.label}</span><span className="tabular-nums text-muted-foreground">{Math.round(x.weight * x.earned)} / {x.weight}</span></div>
              <div className="mt-1 h-1.5 rounded-full bg-muted"><div className={`h-full rounded-full ${x.earned >= 1 ? "bg-foreground" : "bg-signal"}`} style={{ width: `${x.earned * 100}%` }} /></div>
              {x.earned < 1 && <button type="button" onClick={() => navigate(x.to)} className="mt-1 text-xs underline underline-offset-2">{x.next}</button>}
            </li>
          ))}
        </ul>
      </CenterDialog>
    </div>
  );
}
