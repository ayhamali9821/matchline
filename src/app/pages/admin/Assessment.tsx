import React, { useState } from "react";
import { Lock, Send } from "lucide-react";
import { toast } from "sonner";
import { KpiCard } from "../../components/ui/KpiCard";
import { Button } from "../../components/ui/button";
import { AdminTable, fmtDate } from "../../components/admin/AdminKit";
import { ASSESSMENT, daysAgo, remindStuck } from "../../data/admin";
import { SOFT_SKILL_GROUPS } from "../../data/softSkills";
import { cn } from "../../utils/cn";

// Assessment (plan section 9, replaces Questions). View only: shows whether the built-in
// assessment works. The admin never adds or edits questions, and students cannot retake it.

// Mock distribution: share of students in each band, per soft skill.
const BANDS = ["0-39%", "40-59%", "60-79%", "80-100%"];
const DIST: Record<string, number[]> = Object.fromEntries(SOFT_SKILL_GROUPS.flatMap((g) => g.skills).map((s, i) => [s,
  s === "Leadership" ? [2, 6, 20, 72] : s === "Conflict resolution" ? [18, 34, 32, 16] : [[8, 26, 44, 22], [6, 22, 48, 24], [10, 30, 40, 20]][i % 3]]));

export function AdminAssessment() {
  const [sent, setSent] = useState<string[]>([]);
  const a = ASSESSMENT;
  const rate = Math.round((a.finished / a.started) * 100);
  const worst = [...a.dropOff].sort((x, y) => y.left - x.left)[0];
  const maxLeft = Math.max(...a.dropOff.map((d) => d.left));
  const easy = Object.entries(DIST).filter(([, d]) => d[3] >= 60).map(([s]) => s);
  const stuck = a.stuck.filter((s) => daysAgo(s.startedAt) >= 7);

  return (
    <div className="space-y-6">
      <p className="flex items-center justify-center gap-2 text-center text-sm text-muted-foreground"><Lock className="size-4" />Questions are built into the backend. This page shows how the assessment is working; nothing here changes it.</p>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Started" value={a.started.toLocaleString()} />
        <KpiCard label="Finished" value={`${rate}%`} hint={`${a.finished.toLocaleString()} students`} accent={rate < 70} />
        <KpiCard label="Average time" value={`${a.avgMinutes} min`} />
        <KpiCard label="Stuck over 7 days" value={stuck.length} hint="Started, not finished" />
      </div>

      <section aria-labelledby="drop-title" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
        <h2 id="drop-title" className="font-semibold">Where students stop</h2>
        <p className="mb-4 text-sm text-muted-foreground">Most leave at question {worst.q} ({worst.left} students). If one point stands out, the assessment may be too long there.</p>
        <ul className="space-y-2">
          {a.dropOff.map((d) => (
            <li key={d.q} className="grid grid-cols-[6rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm">
              <span className="text-muted-foreground">Question {d.q}</span>
              <span className="h-2.5 rounded-full bg-muted"><span className={cn("block h-full rounded-full", d === worst ? "bg-danger" : "bg-foreground")} style={{ width: `${(d.left / maxLeft) * 100}%` }} /></span>
              <span className="text-right tabular-nums">{d.left}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="dist-title" className="rounded-lg border border-card-border bg-card p-5 shadow-soft">
        <h2 id="dist-title" className="font-semibold">Results across all students</h2>
        <p className="mb-4 text-sm text-muted-foreground">{easy.length ? <>Most students score 80% or more in <b>{easy.join(", ")}</b>. Those questions may be too easy; tell the backend team.</> : "Results are spread well."}</p>
        <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted-foreground">
          {BANDS.map((b, i) => <span key={b} className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-sm bg-signal" style={{ opacity: 0.25 + i * 0.25 }} />{b}</span>)}
        </div>
        <div className="grid gap-x-8 gap-y-5 lg:grid-cols-2">
          {SOFT_SKILL_GROUPS.map((g) => (
            <div key={g.group}>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{g.group}</h3>
              {g.skills.map((s) => (
                <div key={s} className="mb-1.5 grid grid-cols-[13rem_minmax(0,1fr)] items-center gap-3 text-sm">
                  <span className={cn("truncate", easy.includes(s) && "font-semibold text-danger")}>{s}</span>
                  <span className="flex h-3 overflow-hidden rounded-full" role="img" aria-label={`${s}: ${DIST[s].map((v, i) => `${v}% ${BANDS[i]}`).join(", ")}`}>
                    {DIST[s].map((v, i) => <span key={i} className="h-full bg-signal" style={{ width: `${v}%`, opacity: 0.25 + i * 0.25 }} />)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="stuck-title" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="stuck-title" className="text-lg font-semibold">Stuck students</h2>
          <Button size="sm" disabled={stuck.every((s) => sent.includes(s.id))} onClick={() => { const left = stuck.filter((s) => !sent.includes(s.id)); remindStuck(left.map((s) => s.name)); setSent([...sent, ...left.map((s) => s.id)]); toast.success(`Reminder sent to ${left.length}`); }}><Send className="size-4" />Remind all</Button>
        </div>
        <AdminTable label="Stuck students" rows={stuck} columns={[
          { key: "n", label: "Student", render: (s) => <span className="font-semibold">{s.name}</span> },
          { key: "st", label: "Started", render: (s) => <span className="text-muted-foreground">{fmtDate(s.startedAt)} · {daysAgo(s.startedAt)} days ago</span> },
          { key: "q", label: "Stopped at", render: (s) => <span>Question {s.at}</span> },
          { key: "x", label: "", className: "md:text-right", render: (s) => sent.includes(s.id) ? <span className="text-sm text-muted-foreground">Reminder sent</span>
            : <Button size="sm" variant="secondary" onClick={() => { remindStuck([s.name]); setSent([...sent, s.id]); toast.success("Reminder sent"); }}>Send reminder</Button> },
        ]} />
      </section>
    </div>
  );
}
