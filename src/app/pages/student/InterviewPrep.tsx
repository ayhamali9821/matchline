import React from "react";
import { Link, useSearchParams } from "react-router";
import { ArrowLeft, CalendarDays, ExternalLink, FlaskConical, MessageSquare } from "lucide-react";
import { Badge } from "../../components/ui/Badge";
import { TrustTag } from "../../components/trust/TrustTag";
import { OPPORTUNITIES } from "../../data/opportunityDetails";
import { useSkillTrust } from "../../data/skillTrust";
import { useTaxonomy, bandOf, fieldOfTrack } from "../../data/taxonomy";
import { useProfile } from "../../data/studentProfile";
import { cn } from "../../utils/cn";

// Interview prep (plan V2 student 6.4): what the role needs next to your levels, which skills will
// likely be tested (5+), your proof links and the raise descriptions companies can see.

const card = "rounded-lg border border-card-border bg-card p-5 shadow-soft sm:p-6";

export function InterviewPrep() {
  const [params] = useSearchParams();
  const o = OPPORTUNITIES.find((x) => x.id === (params.get("o") ?? "o1")) ?? OPPORTUNITIES[0];
  const t = useTaxonomy();
  const mine = useSkillTrust();
  const p = useProfile();
  const field = fieldOfTrack(p.track);
  const iv = p.interviews.find((i) => i.company === o.companyName && i.result === "Waiting");
  const roleSkills = [...o.matchDetails.strong, ...o.matchDetails.missing]
    .map((name) => ({ name, skill: t.skills.find((s) => s.name.toLowerCase() === name.toLowerCase()) }))
    .filter((x) => x.skill);
  const rows = roleSkills.map((x) => ({ ...x, have: mine.find((m) => m.skillId === x.skill!.id) }));
  const tested = rows.filter((r) => r.have && r.have.self >= 5);

  return (
    <div className="space-y-6">
      <Link to="/student/my-activity?tab=applications" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" />My activity</Link>
      <section className={card}>
        <h2 className="text-xl font-semibold">{o.title} · {o.companyName}</h2>
        <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1"><CalendarDays className="size-4" />{iv ? new Date(iv.date + "T10:00").toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "Date to be set"}</span>
          <span>{iv?.mode ?? o.workModel}</span><span>Your match: {o.matchScore}%</span>
        </p>
        <p className="mt-3 text-sm">Companies test what your profile claims. Read your raise descriptions and open your proof links before the interview.</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className={card} aria-labelledby="need-h">
          <h2 id="need-h" className="mb-4 text-lg font-semibold">What the role needs</h2>
          <ul className="divide-y divide-divider">
            {rows.map(({ name, have }) => (
              <li key={name} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="w-32 font-medium">{name}</span>
                {have ? <><span className="text-sm font-semibold tabular-nums">{have.self}/10</span><TrustTag skill={have} />
                  {have.self >= 5 && <Badge variant="status-waiting"><FlaskConical className="size-3.5" />Likely tested</Badge>}</>
                  : <span className="text-sm text-muted-foreground">Not on your profile. Be ready to say how you'd learn it.</span>}
              </li>
            ))}
          </ul>
        </section>

        <section className={card} aria-labelledby="test-h">
          <h2 id="test-h" className="mb-1 text-lg font-semibold">How you may be tested</h2>
          <p className="mb-4 text-sm text-muted-foreground">{field.name}</p>
          <ul className="space-y-3 text-sm">
            {tested.map(({ name, have }) => (
              <li key={name}><span className="font-medium">{name} {have!.self}/10:</span> <span className="text-muted-foreground">{field.interview[bandOf(have!.self)]}</span></li>
            ))}
            {tested.length === 0 && <li className="text-muted-foreground">General questions only.</li>}
          </ul>
        </section>
      </div>

      <section className={card} aria-labelledby="said-h">
        <h2 id="said-h" className="mb-4 text-lg font-semibold">What you told companies</h2>
        <ul className="space-y-4">
          {rows.filter((r) => r.have).map(({ name, have }) => {
            const raises = have!.history.filter((h) => h.by === "student" && h.description);
            if (!raises.length && !have!.evidence.length) return null;
            return (
              <li key={name} className="text-sm">
                <p className="font-medium">{name}</p>
                {raises.map((h, i) => <p key={i} className={cn("mt-1 flex items-start gap-2 rounded-md bg-muted p-3")}><MessageSquare className="mt-0.5 size-4 shrink-0 text-muted-foreground" />"{h.description}" <span className="ml-auto shrink-0 text-xs text-muted-foreground">{h.from} → {h.to}</span></p>)}
                {have!.evidence.map((e) => <a key={e} href={`https://${e}`} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 underline underline-offset-2">{e}<ExternalLink className="size-3.5" /></a>)}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
