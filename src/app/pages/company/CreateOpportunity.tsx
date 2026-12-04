import React, { useMemo, useState } from "react";
import { api, apiEnabled } from "../../api/client";
import { useNavigate, useParams, useSearchParams } from "react-router";
import { companyRoles, hydrateCompany, type ApiRole } from "../../api/companyData";
import { CenterDialog } from "../../components/ui/SidePanel";
import { AlertTriangle, History, Plus, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { StepWizard, useAutosave, type WizardStep } from "../../components/forms/StepWizard";
import { LevelPicker } from "../../components/trust/LevelPicker";
import { Button } from "../../components/ui/button";
import { matches, skillsForTrack, useTaxonomy } from "../../data/taxonomy";
import { SOFT_SKILL_GROUPS, SOFT_SKILL_INFO, isInterviewVisible } from "../../data/softSkills";
import { GroupedPicker } from "../../components/forms/GroupedPicker";
import { liveCount } from "../../data/matching";
import { PAST_ROLES, type RoleDraft } from "../../data/companyRoles";
import { cn } from "../../utils/cn";

// Create opportunity (plan/FRONTEND_PLAN_V2.md phase 5b). Internship only. Seven steps with
// autosave: basics (with "Who can apply"), technical skills with a minimum level and
// Required/Preferred, soft skills from the 15, interests (no weight), weights on two levels with
// presets and effective shares, a match threshold with a live count of students, training
// details, and review. "Start from a past opportunity" copies everything except dates and stats.

const EMPTY: RoleDraft = {
  title: "", summary: "", description: "", tracks: [], who: "anyone", seats: 1, mode: "", city: "", start: "", weeks: 12, hours: 30,
  paid: "paid", amount: "", jobChance: "maybe", deadline: "", skills: [], soft: [], interests: [], technical: 70, threshold: 70, supervisor: "", phases: "", learn: "",
};
const KEY = "matchline-new-role";
const PRESETS = [{ label: "Technical heavy", tech: 70 }, { label: "Balanced", tech: 50 }, { label: "People first", tech: 30 }];
const WHO = [{ id: "anyone", label: "Anyone", text: "Students, graduates, course learners and career switchers." }, { id: "students_graduates", label: "Students and recent graduates", text: "University students and graduates of the last 2 years." }, { id: "university", label: "University students only", text: "Only students who signed up with their university email." }] as const;
const input = "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-medium">{label}{hint && <span className="ml-1 font-normal text-muted-foreground">{hint}</span>}</span>{children}</label>;
}
function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-full px-3 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{children}</button>;
}
/** Equal split that always sums to 100. */
const equal = <T extends { share: number }>(xs: T[]): T[] => xs.map((x, i) => ({ ...x, share: Math.floor(100 / xs.length) + (i < 100 % xs.length ? 1 : 0) }));

function Shares<T extends { share: number }>({ items, label, total, name, onChange }: { items: T[]; label: string; total: number; name: (x: T) => string; onChange: (v: T[]) => void }) {
  const sum = items.reduce((n, x) => n + x.share, 0);
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between"><h3 className="font-medium">{label} <span className="font-normal text-muted-foreground">({total}% of the match)</span></h3>
        <button type="button" onClick={() => onChange(equal(items))} className="text-sm underline underline-offset-2">Split equally</button></div>
      {items.map((x, i) => (
        <div key={name(x)} className="grid grid-cols-[minmax(0,1fr)_6rem_7rem] items-center gap-3 text-sm">
          <span className="truncate">{name(x)}</span>
          <span className="flex items-center gap-1"><input type="number" min={0} max={100} value={x.share} onChange={(e) => onChange(items.map((y, j) => (j === i ? { ...y, share: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } : y)))} aria-label={`${name(x)} share`} className="h-9 w-16 rounded-md border border-input bg-card px-2 text-right tabular-nums" />%</span>
          <span className="text-muted-foreground">= {Math.round((x.share * total) / 100)}% of match</span>
        </div>
      ))}
      {items.length > 0 && sum !== 100 && <p className="text-sm text-danger">These add up to {sum}%. Make them 100%.</p>}
    </section>
  );
}

/** API mode: a saved role as a form draft (edit, or "post again" without the dates). */
const toDraft = (o: ApiRole, copy: boolean): RoleDraft => ({
  title: o.title, summary: o.summary, description: o.description, tracks: o.tracks, who: o.who as RoleDraft["who"], seats: o.seats, mode: o.mode, city: o.city,
  start: copy ? "" : o.start, weeks: o.weeks, hours: o.hours, paid: o.paid as RoleDraft["paid"], amount: o.amount, jobChance: o.jobChance as RoleDraft["jobChance"], deadline: copy ? "" : o.deadline,
  skills: o.skills, soft: o.soft as RoleDraft["soft"], interests: o.interests, technical: o.technical, threshold: o.threshold, supervisor: o.supervisor, phases: o.phases, learn: o.learn,
});
type Impact = { removed: { name: string; reason: string }[]; decide: { name: string; stage: string; reason: string }[]; stay: number; seatsTooLow: number | null };

export function CreateOpportunity() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const t = useTaxonomy();
  const from = PAST_ROLES.find((r) => r.id === params.get("from"));
  const { id: editId } = useParams();
  const source = companyRoles.find((o) => o.id === (editId ?? params.get("copy")));
  const key = editId ? `matchline-edit-${editId}` : source ? `matchline-copy-${source.id}` : KEY;
  const [d, setD, clear] = useAutosave<RoleDraft & { fromId?: string }>(key, source ? toDraft(source, !editId) : from ? { ...from.draft, start: "", deadline: "", fromId: from.id } : EMPTY);
  const [impact, setImpact] = useState<Impact | null>(null), [saving, setSaving] = useState(false);
  const up = (patch: Partial<RoleDraft>) => setD((x) => ({ ...x, ...patch }));
  const [skillQ, setSkillQ] = useState(""), [openSkill, setOpenSkill] = useState("");
  // Fields first; one opens at a time. Editing opens the field of the first picked track.
  const [openField, setOpenField] = useState(() => t.tracks.find((x) => x.id === d.tracks[0])?.field ?? "");
  const past = PAST_ROLES.find((r) => r.id === d.fromId);
  const skillName = (id: string) => t.skills.find((s) => s.id === id)?.name;
  const missingSkills = d.skills.filter((s) => !skillName(s.id));
  const { mine, others } = skillsForTrack(d.tracks);
  const count = useMemo(() => liveCount({ tracks: d.tracks, who: d.who, technical: d.technical, skills: d.skills.filter((s) => skillName(s.id)), soft: d.soft }, d.threshold), [d.tracks, d.who, d.technical, d.skills, d.soft, d.threshold, t]); // eslint-disable-line react-hooks/exhaustive-deps
  const tooFew = count.atThreshold < d.seats * 3;
  const skillSum = d.skills.filter((s) => skillName(s.id)).reduce((n, s) => n + s.share, 0), softSum = d.soft.reduce((n, s) => n + s.share, 0);
  const startFrom = (id: string) => { const r = PAST_ROLES.find((x) => x.id === id); if (r) { setD({ ...r.draft, start: "", deadline: "", fromId: r.id }); toast.success(`Copied from ${r.draft.title}. Set the new dates.`); } };

  const steps: WizardStep[] = [
    { id: "basics", title: "The internship", hint: "Students see this first. Keep the summary short and concrete.", valid: !!d.title.trim() && !!d.summary.trim() && d.summary.length <= 150 && d.description.trim().length >= 50 && d.tracks.length > 0 && !!d.mode && !!d.start && !!d.deadline && d.seats > 0, render: () => (
      <div className="space-y-5">
        {!past && !source && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-card-border bg-card p-4">
            <History className="size-5 text-muted-foreground" /><span className="flex-1 text-sm">Start from a past opportunity?</span>
            <select onChange={(e) => e.target.value && startFrom(e.target.value)} defaultValue="" aria-label="Start from a past opportunity" className="h-10 w-full min-w-0 max-w-full rounded-md border border-input bg-card px-2 text-sm sm:w-auto">
              <option value="">Choose a closed role</option>{PAST_ROLES.map((r) => <option key={r.id} value={r.id}>{r.draft.title} (closed {r.closedAt})</option>)}</select>
          </div>
        )}
        {past && (
          <div className="space-y-2 rounded-lg border border-card-border bg-card p-4 text-sm">
            <p className="font-medium">Posted again from {past.draft.title} (closed {past.closedAt})</p>
            <p className="text-muted-foreground">Last time: {past.last.applied} applied · {past.last.interviewed} interviewed · {past.last.hired} hired · average match of hires {past.last.avgMatchOfHires}%</p>
            <p className="text-muted-foreground">Everything was copied except the dates, applicants and results. Set the new dates below.</p>
          </div>
        )}
        {missingSkills.length > 0 && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{missingSkills.length} skill{missingSkills.length > 1 ? "s" : ""} from the old role no longer exist{missingSkills.length > 1 ? "" : "s"} (removed or merged by the Matchline team). Check the skills step.</p>}
        <Field label="Title"><input value={d.title} onChange={(e) => up({ title: e.target.value })} placeholder="e.g. Frontend Engineering Intern" className={input} /></Field>
        <Field label="Short summary" hint={`(${d.summary.length}/150)`}><input value={d.summary} maxLength={150} onChange={(e) => up({ summary: e.target.value })} className={input} /></Field>
        <Field label="Full description" hint="(at least 50 characters)"><textarea value={d.description} onChange={(e) => up({ description: e.target.value })} rows={4} className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></Field>
        <fieldset><legend className="mb-2 text-sm font-medium">Tracks this role is for</legend>
          <div className="flex flex-wrap gap-2">{t.fields.map((f) => { const n = d.tracks.filter((x) => t.tracks.find((y) => y.id === x)?.field === f.id).length; return <button key={f.id} type="button" aria-expanded={openField === f.id} onClick={() => setOpenField(openField === f.id ? "" : f.id)} className={cn("rounded-md border px-4 py-2 text-sm", openField === f.id ? "border-signal bg-signal-tint font-medium text-signal" : n ? "border-signal/50" : "border-input hover:bg-quiet-hover")}>{f.name}{n > 0 && <span className="ml-1.5 text-signal">· {n}</span>}</button>; })}</div>
          {openField && <div className="mt-3 flex flex-wrap gap-1.5">{t.tracks.filter((x) => x.field === openField && !x.hidden).map((x) => <Chip key={x.id} on={d.tracks.includes(x.id)} onClick={() => up({ tracks: d.tracks.includes(x.id) ? d.tracks.filter((y) => y !== x.id) : [...d.tracks, x.id] })}>{x.name}</Chip>)}</div>}
        </fieldset>
        <fieldset><legend className="mb-2 text-sm font-medium">Who can apply</legend>
          <div className="grid gap-2 sm:grid-cols-3">{WHO.map((w) => <button key={w.id} type="button" aria-pressed={d.who === w.id} onClick={() => up({ who: w.id })} className={cn("rounded-md border p-3 text-left", d.who === w.id ? "border-signal bg-signal-tint" : "border-card-border bg-card")}><span className="block text-sm font-medium">{w.label}</span><span className="text-xs text-muted-foreground">{w.text}</span></button>)}</div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Seats"><input type="number" min={1} value={d.seats} onChange={(e) => up({ seats: Math.max(1, Number(e.target.value) || 1) })} className={input} /></Field>
          <Field label="Work mode"><select value={d.mode} onChange={(e) => up({ mode: e.target.value })} className={input}><option value="">Choose</option>{["On site", "Hybrid", "Online"].map((m) => <option key={m}>{m}</option>)}</select></Field>
          <Field label="City"><input value={d.city} onChange={(e) => up({ city: e.target.value })} placeholder={d.mode === "Online" ? "Not needed" : "Amman"} className={input} /></Field>
          <Field label="Start date"><input type="date" value={d.start} onChange={(e) => up({ start: e.target.value })} className={input} /></Field>
          <Field label="Length" hint="(weeks)"><input type="number" min={1} value={d.weeks} onChange={(e) => up({ weeks: Number(e.target.value) || 1 })} className={input} /></Field>
          <Field label="Hours per week"><input type="number" min={5} max={48} value={d.hours} onChange={(e) => up({ hours: Number(e.target.value) || 0 })} className={input} /></Field>
          <Field label="Pay"><select value={d.paid} onChange={(e) => up({ paid: e.target.value as RoleDraft["paid"] })} className={input}><option value="paid">Paid</option><option value="unpaid">Unpaid</option></select></Field>
          {d.paid === "paid" && <Field label="Amount or range"><input value={d.amount} onChange={(e) => up({ amount: e.target.value })} placeholder="e.g. 250-300 JOD / month" className={input} /></Field>}
          <Field label="Job after the internship"><select value={d.jobChance} onChange={(e) => up({ jobChance: e.target.value as RoleDraft["jobChance"] })} className={input}><option value="yes">Yes</option><option value="maybe">Maybe</option><option value="no">No</option></select></Field>
          <Field label="Apply by"><input type="date" value={d.deadline} onChange={(e) => up({ deadline: e.target.value })} className={input} /></Field>
        </div>
      </div>) },
    { id: "skills", title: "Technical skills", hint: "Set the lowest level that works for you. Required skills weigh much more in the match than Preferred ones.", valid: d.skills.filter((s) => skillName(s.id)).length > 0, render: () => (
      <div className="space-y-4">
        <ul className="space-y-2">
          {d.skills.map((s) => (
            <li key={s.id} className={cn("rounded-lg border bg-card", skillName(s.id) ? "border-card-border" : "border-danger")}>
              <div className="flex flex-wrap items-center gap-3 p-3">
                <button type="button" onClick={() => setOpenSkill(openSkill === s.id ? "" : s.id)} aria-expanded={openSkill === s.id} className="min-w-0 flex-1 text-left">
                  <span className="font-semibold">{skillName(s.id) ?? "Removed skill"}</span><span className="ml-2 text-sm text-muted-foreground">{skillName(s.id) ? `at least ${s.min}/10` : "remove it"}</span></button>
                {skillName(s.id) && <div role="group" aria-label="Required or preferred" className="inline-flex rounded-md border border-input p-0.5">
                  {[true, false].map((r) => <button key={String(r)} type="button" aria-pressed={s.required === r} onClick={() => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, required: r } : x)) })} className={cn("h-8 rounded-sm px-2.5 text-xs", s.required === r ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground")}>{r ? "Required" : "Preferred"}</button>)}
                </div>}
                <button type="button" aria-label="Remove skill" onClick={() => up({ skills: equal(d.skills.filter((x) => x.id !== s.id)) })} className="grid size-9 place-items-center rounded-md hover:bg-quiet-hover"><Trash2 className="size-4" /></button>
              </div>
              {openSkill === s.id && skillName(s.id) && <div className="border-t border-divider p-3"><LevelPicker mode="company" skillId={s.id} skillName={skillName(s.id)!} track={d.tracks[0] ?? "cs"} value={s.min} onChange={(v) => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, min: v } : x)) })} /></div>}
            </li>
          ))}
        </ul>
        <label className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" /><input value={skillQ} onChange={(e) => setSkillQ(e.target.value)} placeholder="Search skills" aria-label="Search skills" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
        <div className="flex flex-wrap gap-2">{[...mine, ...(skillQ ? others : [])].filter((s) => matches(skillQ, s) && !d.skills.some((x) => x.id === s.id)).slice(0, 20).map((s) => (
          <button key={s.id} type="button" onClick={() => { up({ skills: equal([...d.skills, { id: s.id, min: 5, required: true, share: 0 }]) }); setOpenSkill(s.id); }} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-sm hover:bg-quiet-hover"><Plus className="size-3.5" />{s.name}</button>))}</div>
      </div>) },
    { id: "soft", title: "Soft skills", hint: "Pick the ones that matter most for this role. Most good roles use 3 to 7.", valid: d.soft.length > 0, render: () => (
      <div className="space-y-4">
        <GroupedPicker range={[3, 7]} selected={d.soft.map((x) => x.skill)}
          groups={SOFT_SKILL_GROUPS.map((g) => ({ name: g.group, items: g.skills.map((s) => ({ id: s, label: s, info: SOFT_SKILL_INFO[s], tag: isInterviewVisible(s) ? undefined : "Rated during training" })) }))}
          onToggle={(s) => { const on = d.soft.some((x) => x.skill === s); up({ soft: equal(on ? d.soft.filter((x) => x.skill !== s) : [...d.soft, { skill: s, share: 0 }]) }); }} />
        {d.soft.length > 7 && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{d.soft.length} soft skills spread the weight thin. 3 to 7 usually gives a clearer match.</p>}
        <p className="text-xs text-muted-foreground">Skills tagged "Rated during training" aren't rated after the interview; they still count in the match through the assessment. Tap ⓘ to read what a skill means.</p>
      </div>) },
    { id: "interests", title: "Interests", hint: "What students who'd enjoy this role want to work on. Interests have no weight; they help students find the role.", render: () => (
      <GroupedPicker selected={d.interests} onToggle={(id) => up({ interests: d.interests.includes(id) ? d.interests.filter((x) => x !== id) : [...d.interests, id] })}
        groups={(() => {
          const shown = t.interests.filter((i) => d.tracks.length === 0 || i.tracks.some((x) => d.tracks.includes(x)));
          const fieldOf = (i: (typeof shown)[number]) => t.tracks.find((tr) => tr.id === (i.tracks.find((x) => d.tracks.includes(x)) ?? i.tracks[0]))?.field;
          return t.fields.map((f) => ({ name: f.name, items: shown.filter((i) => fieldOf(i) === f.id).map((i) => {
            const related = i.skills.map((k) => t.skills.find((x) => x.id === k)?.name).filter(Boolean);
            return { id: i.id, label: i.name, info: related.length ? `Students into this often work with ${related.join(", ")}.` : undefined };
          }) }));
        })()} />) },
    { id: "weights", title: "Weights and who sees it", hint: "How the match is calculated, and how close a student must be to see this role.", valid: skillSum === 100 && softSum === 100, render: () => (
      <div className="space-y-6">
        <section className="space-y-3">
          <div className="flex flex-wrap gap-2">{PRESETS.map((p) => <Chip key={p.label} on={d.technical === p.tech} onClick={() => up({ technical: p.tech })}>{p.label} {p.tech}/{100 - p.tech}</Chip>)}</div>
          <div className="flex items-center gap-4"><span className="w-28 text-sm">Technical <b className="tabular-nums">{d.technical}%</b></span>
            <input type="range" min={10} max={90} step={5} value={d.technical} onChange={(e) => up({ technical: Number(e.target.value) })} aria-label="Technical versus soft skills" className="flex-1 accent-[var(--signal)]" />
            <span className="w-28 text-right text-sm">Soft <b className="tabular-nums">{100 - d.technical}%</b></span></div>
        </section>
        <Shares label="Technical skills" total={d.technical} items={d.skills.filter((s) => skillName(s.id))} name={(x) => skillName(x.id)!} onChange={(v) => up({ skills: v })} />
        <Shares label="Soft skills" total={100 - d.technical} items={d.soft} name={(x) => x.skill} onChange={(v) => up({ soft: v })} />
        <section className="space-y-3 rounded-lg border border-card-border bg-card p-4">
          <div className="flex items-center gap-4"><span className="text-sm">Show to students with</span>
            <input type="range" min={40} max={90} step={5} value={d.threshold} onChange={(e) => up({ threshold: Number(e.target.value) })} aria-label="Match threshold" className="flex-1 accent-[var(--signal)]" />
            <b className="w-28 shrink-0 text-right tabular-nums">{d.threshold}%+ match</b></div>
          <p className="flex items-center gap-2 text-lg"><Users className="size-5 text-signal" /><b className="tabular-nums">{count.atThreshold}</b> students match {d.threshold}% or more right now</p>
          <p className="text-sm text-muted-foreground">60%: {count.at60} · 70%: {count.at70} · 80%: {count.at80} · out of {count.pool} who can apply</p>
          {tooFew && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />Too few students for {d.seats} seat{d.seats > 1 ? "s" : ""} (aim for at least {d.seats * 3}). Lower the threshold or the required levels.</p>}
          <p className="text-xs text-muted-foreground">Students below the threshold don't see the role in their matches, but can still apply if they find it.</p>
        </section>
      </div>) },
    { id: "training", title: "Training details", hint: "What the student will do and learn.", valid: !!d.supervisor.trim() && !!d.learn.trim(), render: () => (
      <div className="space-y-4">
        <Field label="Supervisor"><input value={d.supervisor} onChange={(e) => up({ supervisor: e.target.value })} placeholder="Name and role" className={input} /></Field>
        <Field label="Phases" hint="(optional)"><textarea value={d.phases} onChange={(e) => up({ phases: e.target.value })} rows={3} placeholder="e.g. Weeks 1-2 onboarding, 3-10 features, 11-12 demo" className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></Field>
        <Field label="What the student will learn"><textarea value={d.learn} onChange={(e) => up({ learn: e.target.value })} rows={3} className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></Field>
      </div>) },
    { id: "review", title: "Review and publish", render: () => (
      <dl className="divide-y divide-divider rounded-lg border border-card-border bg-card text-sm">
        {([["Role", `${d.title} · ${d.seats} seat${d.seats > 1 ? "s" : ""} · ${d.mode}${d.city ? `, ${d.city}` : ""}`], ["Who can apply", WHO.find((w) => w.id === d.who)?.label], ["Dates", `Starts ${d.start} · ${d.weeks} weeks · ${d.hours} h/week · apply by ${d.deadline}`],
          ["Pay", d.paid === "paid" ? `Paid${d.amount ? `, ${d.amount}` : ""}` : "Unpaid"], ["Job after", d.jobChance],
          ["Technical", d.skills.filter((s) => skillName(s.id)).map((s) => `${skillName(s.id)} ${s.min}+ ${s.required ? "required" : "preferred"} (${Math.round((s.share * d.technical) / 100)}%)`).join(" · ")],
          ["Soft", d.soft.map((s) => `${s.skill} (${Math.round((s.share * (100 - d.technical)) / 100)}%)`).join(" · ")], ["Interests", d.interests.map((id) => t.interests.find((i) => i.id === id)?.name).join(", ") || "—"],
          ["Shown to", `${d.threshold}%+ match · ${count.atThreshold} students now`], ["Supervisor", d.supervisor]] as const)
          .map(([k, v]) => <div key={k} className="flex gap-3 p-4"><dt className="w-32 shrink-0 text-muted-foreground">{k}</dt><dd className="min-w-0 flex-1 break-words">{v || "—"}</dd></div>)}
      </dl>) },
  ];

  const body = () => ({ title: d.title, summary: d.summary, description: d.description, tracks: d.tracks, who: d.who, seats: Number(d.seats), mode: d.mode, city: d.city,
        start: d.start || undefined, weeks: Number(d.weeks), hours: Number(d.hours), paid: d.paid, amount: d.amount || undefined, jobChance: d.jobChance, deadline: d.deadline || undefined,
        skills: d.skills.filter((s) => s.share > 0), soft: d.soft.map((s) => ({ skill: s.skill, share: s.share })), interests: d.interests,
        technical: d.technical, threshold: d.threshold, supervisor: d.supervisor || undefined, phases: d.phases || undefined, learn: d.learn || undefined });
  const done = () => { clear(); try { localStorage.removeItem(`${key}:step`); } catch { /* storage blocked */ } };
  // Edit (API mode): first show who the change affects, then save on confirm.
  const checkEdit = async () => {
    setSaving(true);
    try { setImpact(await api<Impact>(`/company/opportunities/${editId}/edit-impact`, { method: "POST", body: body() })); }
    catch (e) { toast.error(`Not checked: ${(e as Error).message}`); }
    setSaving(false);
  };
  const saveEdit = async () => {
    setSaving(true);
    try { await api(`/company/opportunities/${editId}`, { method: "PUT", body: body() }); }
    catch (e) { setSaving(false); toast.error(`Not saved: ${(e as Error).message}`); return; }
    await hydrateCompany().catch(() => undefined);
    done(); setSaving(false);
    toast.success(impact?.removed.length ? `Saved. ${impact.removed.length} applicant${impact.removed.length > 1 ? "s were" : " was"} told with an apology.` : "Changes saved.");
    navigate("/company/opportunities");
  };

  const finish = async (status: "Active" | "Draft") => {
    if (apiEnabled) {
      try { await api("/company/opportunities", { method: "POST", body: { ...body(), publish: status === "Active" } }); await hydrateCompany().catch(() => undefined); }
      catch (e) { toast.error(`Not saved: ${(e as Error).message}`); return; }
    }
    try { const list = JSON.parse(localStorage.getItem("matchline-company-new-roles") ?? "[]"); localStorage.setItem("matchline-company-new-roles", JSON.stringify([{ ...d, status, postedFrom: past?.draft.title, at: new Date().toISOString() }, ...list])); } catch { /* storage blocked */ }
    done();
    toast.success(status === "Active" ? `${d.title} is live. ${count.atThreshold} students can see it.` : "Saved as a draft");
    navigate("/company/opportunities");
  };

  return (
    <div className="space-y-4">
      <StepWizard storageKey={key} steps={steps} finishLabel={editId ? "Save changes" : "Publish"} saving={saving} onFinish={() => (editId ? checkEdit() : finish("Active"))} />
      {!editId && <div className="mx-auto flex max-w-3xl justify-end"><Button variant="quiet" onClick={() => finish("Draft")}>Save as draft</Button></div>}
      {impact && (
        <CenterDialog open onOpenChange={(o) => !o && setImpact(null)} title="Before you save" width="max-w-lg"
          footer={<><Button variant="secondary" onClick={() => setImpact(null)}>Keep editing</Button><Button variant={impact.removed.length ? "danger" : "primary"} loading={saving} disabled={!!impact.seatsTooLow} onClick={saveEdit}>Save changes</Button></>}>
          <div className="space-y-4 text-sm">
            {impact.seatsTooLow && <p role="alert" className="rounded-md bg-danger-tint px-3 py-2 text-danger">You already accepted {impact.seatsTooLow} students. Seats can't go below that.</p>}
            {impact.removed.length === 0 && impact.decide.length === 0 && <p>No applicant is affected. {impact.stay} stay as they are.</p>}
            {impact.removed.length > 0 && <section><h3 className="mb-1 flex items-center gap-2 font-medium"><AlertTriangle className="size-4 text-danger" />{impact.removed.length} applicant{impact.removed.length > 1 ? "s" : ""} will be removed</h3>
              <p className="mb-2 text-muted-foreground">They no longer match. Each gets an apology with the exact reason and similar opportunities.</p>
              <ul className="space-y-1">{impact.removed.map((r) => <li key={r.name} className="rounded-md bg-muted px-3 py-2"><span className="font-medium">{r.name}</span>: {r.reason}</li>)}</ul></section>}
            {impact.decide.length > 0 && <section><h3 className="mb-1 font-medium">{impact.decide.length} applicant{impact.decide.length > 1 ? "s" : ""} in interview or later no longer match</h3>
              <p className="mb-2 text-muted-foreground">They stay. You decide about them in the pipeline.</p>
              <ul className="space-y-1">{impact.decide.map((r) => <li key={r.name} className="rounded-md bg-muted px-3 py-2"><span className="font-medium">{r.name}</span> ({r.stage}): {r.reason}</li>)}</ul></section>}
            {(impact.removed.length > 0 || impact.decide.length > 0) && <p className="text-muted-foreground">{impact.stay} other applicant{impact.stay === 1 ? "" : "s"} stay as they are.</p>}
          </div>
        </CenterDialog>
      )}
    </div>
  );
}
