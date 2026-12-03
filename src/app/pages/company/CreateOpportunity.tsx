import React, { useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { AlertTriangle, Briefcase, Building2, Check, History, Lightbulb, Megaphone, Minus, Palette, Pencil, Plus, Search, Sparkles, Users, X } from "lucide-react";
import { toast } from "sonner";
import { api, apiEnabled } from "../../api/client";
import { StepWizard, WizardField, useAutosave, type StepError, type WizardStep } from "../../components/forms/StepWizard";
import { Button } from "../../components/ui/button";
import { CenterDialog } from "../../components/ui/SidePanel";
import { matches, skillsForTrack, useTaxonomy } from "../../data/taxonomy";
import { SOFT_SKILL_GROUPS } from "../../data/softSkills";
import { liveCount, studentPool } from "../../data/matching";
import { PAST_ROLES, type RoleDraft } from "../../data/companyRoles";
import { cn } from "../../utils/cn";

// Create opportunity, redesigned (plan/UX_REVIEW_PLAN.md section 1). Four steps; each choice reveals
// the next. The company never types a number: levels and importance are words, the technical/soft
// balance and the reach are cards ("Custom" is one 20-80 slider). Words become numbers only here,
// in toRoleDraft(), which is what the matching and the API receive.

type Level = "basic" | "working" | "strong";
type SoftLevel = "good" | "strong" | "excellent";
type Imp = "essential" | "important" | "nice";
type WeightMode = "smart" | "balanced" | "skills" | "people" | "custom";
type Reach = "wide" | "balanced" | "selective";
interface Draft {
  title: string; field: string; tracks: string[]; who: RoleDraft["who"] | ""; mode: string; city: string;
  start: string; weeks: number; hours: number; deadline: string; seats: number;
  paid: RoleDraft["paid"] | ""; amount: string; payPeriod: "month" | "total"; jobChance: RoleDraft["jobChance"];
  summary: string; description: string;
  skills: { id: string; level: Level; imp: Imp }[]; soft: { skill: string; level: SoftLevel; imp: Imp }[];
  interests: string[]; interestsTouched: boolean;
  weight: WeightMode; customTech: number; reach: Reach;
  supervisor: string; learn: string; phases: string; fromId?: string;
}
const EMPTY: Draft = {
  title: "", field: "", tracks: [], who: "", mode: "", city: "", start: "", weeks: 12, hours: 30, deadline: "", seats: 1,
  paid: "", amount: "", payPeriod: "month", jobChance: "maybe", summary: "", description: "",
  skills: [], soft: [], interests: [], interestsTouched: false, weight: "smart", customTech: 60, reach: "balanced",
  supervisor: "", learn: "", phases: "",
};
const KEY = "matchline-new-role-v2";

// Words → numbers (hidden from the company)
const MIN: Record<Level, number> = { basic: 3, working: 5, strong: 8 };
const IMP_W: Record<Imp, number> = { essential: 3, important: 2, nice: 1 };
const REACH: Record<Reach, number> = { wide: 55, balanced: 65, selective: 80 };
const LEVELS: [Level, string][] = [["basic", "Basic"], ["working", "Working"], ["strong", "Strong"]];
const SOFT_LEVELS: [SoftLevel, string][] = [["good", "Good"], ["strong", "Strong"], ["excellent", "Excellent"]];
const IMPS: [Imp, string][] = [["essential", "Essential"], ["important", "Important"], ["nice", "Nice to have"]];
const FIELD_ICON: Record<string, typeof Briefcase> = { it: Briefcase, marketing: Megaphone, media: Megaphone, design: Palette, business: Building2 };
const WHO = [{ id: "anyone", label: "Anyone", text: "Students, graduates, course learners and career switchers" }, { id: "students_graduates", label: "Students and recent graduates", text: "University students and graduates of the last 2 years" }, { id: "university", label: "Verified university students only", text: "Only students with a current Verified student badge" }] as const;
const WEIGHTS: { id: WeightMode; label: string; text: string; tech?: number }[] = [
  { id: "smart", label: "Smart", text: "We work it out from the skills you chose" },
  { id: "balanced", label: "Balanced", text: "Technical work and working with people", tech: 60 },
  { id: "skills", label: "Skills first", text: "Purely technical roles", tech: 80 },
  { id: "people", label: "People first", text: "Customer, sales, coordination, media", tech: 40 },
  { id: "custom", label: "Custom", text: "Set the balance yourself" },
];
const REACHES: { id: Reach; label: string; text: string }[] = [
  { id: "wide", label: "Wide", text: "Reaches more students" },
  { id: "balanced", label: "Balanced", text: "Recommended" },
  { id: "selective", label: "Selective", text: "Only the closest fits" },
];

/** Integer shares that always add up to 100 (largest remainder). */
function shares<T>(items: T[], weight: (x: T) => number): number[] {
  const total = items.reduce((n, x) => n + weight(x), 0) || 1;
  const raw = items.map((x) => (weight(x) * 100) / total);
  const out = raw.map(Math.floor);
  let left = 100 - out.reduce((n, x) => n + x, 0);
  raw.map((r, i) => [r - Math.floor(r), i] as const).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left-- > 0) out[i]++; });
  return items.length ? out : [];
}

/** Technical share of the match, from the weight card. */
function techShare(d: Draft): number {
  if (!d.skills.length) return 0;
  if (!d.soft.length) return 100;
  const card = WEIGHTS.find((w) => w.id === d.weight);
  if (d.weight === "custom") return d.customTech;
  if (card?.tech) return card.tech;
  // Smart: start from the field, lean towards the side with more (and more essential) skills.
  const base = d.field === "it" ? 70 : d.field === "design" ? 60 : 50;
  const ess = (xs: { imp: Imp }[]) => xs.filter((x) => x.imp === "essential").length;
  const raw = base + 5 * (ess(d.skills) - ess(d.soft)) + 2 * (d.skills.length - d.soft.length);
  return Math.max(40, Math.min(80, Math.round(raw / 5) * 5));
}

/** The shape the matching and the API take. */
function toRoleDraft(d: Draft, interests: string[]): RoleDraft {
  const ts = shares(d.skills, (s) => IMP_W[s.imp]), ss = shares(d.soft, (s) => IMP_W[s.imp]);
  return {
    title: d.title.trim(), summary: d.summary.trim(), description: d.description.trim(), tracks: d.tracks, who: (d.who || "anyone") as RoleDraft["who"],
    seats: d.seats, mode: d.mode, city: d.mode === "Online" ? "" : d.city, start: d.start, weeks: d.weeks, hours: d.hours,
    paid: (d.paid || "unpaid") as RoleDraft["paid"], amount: d.paid === "paid" && d.amount ? `${d.amount} JOD ${d.payPeriod === "month" ? "/ month" : "total"}` : "",
    jobChance: d.jobChance, deadline: d.deadline,
    skills: d.skills.map((s, i) => ({ id: s.id, min: MIN[s.level], required: s.imp === "essential", share: ts[i] })),
    soft: d.soft.map((s, i) => ({ skill: s.skill, share: ss[i] })), interests,
    technical: techShare(d), threshold: REACH[d.reach], supervisor: d.supervisor.trim(), phases: d.phases.trim(), learn: d.learn.trim(),
  };
}

/** A past role (old number-based shape) as a new draft. */
function fromPast(r: RoleDraft, t: ReturnType<typeof useTaxonomy>, id: string): Draft {
  const track = t.tracks.find((x) => r.tracks.includes(x.id));
  const lvl = (min: number): Level => (min >= 8 ? "strong" : min >= 5 ? "working" : "basic");
  const [amount, per] = r.amount.split("JOD");
  return {
    ...EMPTY, title: r.title, field: track?.field ?? "", tracks: r.tracks, who: r.who, mode: r.mode, city: r.city, weeks: r.weeks, hours: r.hours, seats: r.seats,
    paid: r.paid, amount: (amount ?? "").replace(/[^\d-]/g, ""), payPeriod: per?.includes("month") ? "month" : "total", jobChance: r.jobChance,
    summary: r.summary, description: r.description, interests: r.interests, interestsTouched: true,
    skills: r.skills.filter((s) => s.share > 0).map((s) => ({ id: s.id, level: lvl(s.min), imp: s.required ? "essential" : "important" })),
    soft: r.soft.map((s) => ({ skill: s.skill, level: "strong", imp: "important" })),
    supervisor: r.supervisor, learn: r.learn, phases: r.phases, fromId: id,
  };
}

const input = "h-11 w-full rounded-md border border-input bg-card px-3 text-sm outline-none focus:border-signal focus:ring-2 focus:ring-signal/25";
function Choice({ on, onClick, children, className }: { on: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return <button type="button" aria-pressed={on} onClick={onClick} className={cn("rounded-lg border p-3 text-left transition-colors", on ? "border-signal bg-signal-tint ring-1 ring-signal" : "border-card-border bg-card hover:border-secondary-border-hover", className)}>{children}</button>;
}
function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return <div role="group" aria-label={label} className="inline-flex flex-wrap rounded-md border border-input p-0.5">{options.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("h-8 rounded-sm px-3 text-sm", value === v ? "bg-primary font-medium text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>{l}</button>)}</div>;
}
const fmtDate = (iso: string) => (iso ? new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—");

export function CreateOpportunity() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const t = useTaxonomy();
  const fromParam = PAST_ROLES.find((r) => r.id === params.get("from"));
  const [d, setD, clear] = useAutosave<Draft>(KEY, fromParam ? fromPast(fromParam.draft, t, fromParam.id) : EMPTY);
  const up = (patch: Partial<Draft>) => setD((x) => ({ ...x, ...patch }));
  const [skillQ, setSkillQ] = useState("");
  const [exitOpen, setExitOpen] = useState(false), [confirmOpen, setConfirmOpen] = useState(false), [published, setPublished] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const past = PAST_ROLES.find((r) => r.id === d.fromId);
  const skillName = (id: string) => t.skills.find((s) => s.id === id)?.name ?? id;
  const field = t.fields.find((f) => f.id === d.field);

  // Interests: pre-selected from the chosen skills until the company changes them.
  const suggestedInterests = useMemo(() => t.interests.filter((i) => i.skills.some((s) => d.skills.some((x) => x.id === s))).map((i) => i.id), [t, d.skills]);
  const interests = d.interestsTouched ? d.interests : suggestedInterests;
  const role = toRoleDraft(d, interests);
  const count = useMemo(() => liveCount({ tracks: role.tracks, who: role.who, technical: role.technical, skills: role.skills, soft: role.soft }, role.threshold),
    [JSON.stringify(role.skills), JSON.stringify(role.soft), role.technical, role.threshold, role.who, role.tracks.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const reachCount = (r: Reach) => liveCount({ tracks: role.tracks, who: role.who, technical: role.technical, skills: role.skills, soft: role.soft }, REACH[r]).atThreshold;
  const pool = studentPool();
  const rarePct = (id: string, level: Level) => Math.round((pool.filter((s) => (s.skills[id]?.level ?? 0) >= MIN[level]).length / pool.length) * 100);

  const startFrom = (id: string) => { const r = PAST_ROLES.find((x) => x.id === id); if (r) { setD(fromPast(r.draft, t, r.id)); toast.success(`Copied from ${r.draft.title}. Set the new dates.`); } };

  // ── Step 1: what is the opportunity? One question at a time.
  const needsCity = d.mode === "On site" || d.mode === "Hybrid";
  const answered = [
    !!d.title.trim(), d.tracks.length > 0, !!d.who, !!d.mode && (!needsCity || !!d.city.trim()), !!d.start && !!d.deadline, d.seats > 0,
    d.paid === "unpaid" || (d.paid === "paid" && !!d.amount.trim()), !!d.summary.trim() && d.description.trim().length >= 50,
  ];
  const reveal = (n: number) => answered.slice(0, n).every(Boolean);
  const e1: StepError[] = [
    !d.title.trim() && { field: "title", message: "Give the opportunity a name" },
    !d.tracks.length && { field: "tracks", message: "Choose the field and at least one track" },
    !d.who && { field: "who", message: "Choose who can apply" },
    !d.mode && { field: "mode", message: "Choose how the work happens" },
    needsCity && !d.city.trim() && { field: "mode", message: "Write the city" },
    !d.start && { field: "dates", message: "Choose the start date" },
    !d.deadline && { field: "dates", message: "Choose the application deadline" },
    !!d.start && !!d.deadline && d.deadline >= d.start && { field: "dates", message: `The deadline must be before the start (${fmtDate(d.start)})` },
    !d.paid && { field: "pay", message: "Say whether it is paid" },
    d.paid === "paid" && !d.amount.trim() && { field: "pay", message: "Write the amount" },
    !d.summary.trim() && { field: "about", message: "Write a short summary" },
    d.summary.length > 150 && { field: "about", message: "Keep the summary to 150 characters" },
    d.description.trim().length < 50 && { field: "about", message: "Write a description of at least 50 characters" },
  ].filter(Boolean) as StepError[];

  const step1 = () => (
    <div className="space-y-8">
      {!past ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-card-border bg-card p-4">
          <History className="size-5 text-muted-foreground" /><span className="flex-1 text-sm">Copy a past opportunity?</span>
          <select onChange={(e) => e.target.value && startFrom(e.target.value)} defaultValue="" aria-label="Copy a past opportunity" className="h-10 w-full min-w-0 max-w-full rounded-md border border-input bg-card px-2 text-sm sm:w-auto">
            <option value="">Start from scratch</option>{PAST_ROLES.map((r) => <option key={r.id} value={r.id}>{r.draft.title} (closed {r.closedAt})</option>)}</select>
        </div>
      ) : <p className="rounded-lg border border-card-border bg-card p-4 text-sm">Copied from <b>{past.draft.title}</b>. Last time: {past.last.applied} applied, {past.last.hired} hired. Set the new dates below.</p>}

      <WizardField id="title" label="What is the opportunity called?">
        <input value={d.title} onChange={(e) => up({ title: e.target.value })} placeholder="e.g. Frontend Engineering Intern" className={cn(input, "h-12 text-base")} />
      </WizardField>

      {reveal(1) && <WizardField id="tracks" label="Which field?">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{t.fields.map((f) => { const I = FIELD_ICON[f.id] ?? Sparkles; return (
          <Choice key={f.id} on={d.field === f.id} onClick={() => up({ field: f.id, tracks: d.field === f.id ? d.tracks : [] })} className="flex flex-col items-center gap-2 text-center"><I className="size-5" /><span className="text-sm font-medium">{f.name}</span></Choice>); })}</div>
        {field && <div className="pt-2"><p className="mb-2 text-sm text-muted-foreground">Which tracks? Choose one or more.</p><div className="flex flex-wrap gap-2">
          {t.tracks.filter((x) => x.field === field.id && !x.hidden).map((x) => { const on = d.tracks.includes(x.id); return <button key={x.id} type="button" aria-pressed={on} onClick={() => up({ tracks: on ? d.tracks.filter((y) => y !== x.id) : [...d.tracks, x.id] })} className={cn("rounded-full px-3 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{on && <Check className="mr-1 inline size-3.5" />}{x.name}</button>; })}</div></div>}
      </WizardField>}

      {reveal(2) && <WizardField id="who" label="Who can apply?">
        <div className="grid gap-2 sm:grid-cols-3">{WHO.map((w) => <Choice key={w.id} on={d.who === w.id} onClick={() => up({ who: w.id })}><span className="block text-sm font-medium">{w.label}</span><span className="text-xs text-muted-foreground">{w.text}</span></Choice>)}</div>
      </WizardField>}

      {reveal(3) && <WizardField id="mode" label="How does the work happen?">
        <div className="grid grid-cols-3 gap-2">{["On site", "Hybrid", "Online"].map((m) => <Choice key={m} on={d.mode === m} onClick={() => up({ mode: m })} className="text-center text-sm font-medium">{m === "Online" ? "Remote" : m}</Choice>)}</div>
        {needsCity && <div className="pt-2"><input value={d.city} onChange={(e) => up({ city: e.target.value })} placeholder="City, e.g. Amman" aria-label="City" className={input} /></div>}
      </WizardField>}

      {reveal(4) && <WizardField id="dates" label="When, and for how long?">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1"><span className="text-xs text-muted-foreground">Starts on</span><input type="date" value={d.start} onChange={(e) => up({ start: e.target.value })} className={input} /></label>
          <label className="space-y-1"><span className="text-xs text-muted-foreground">Apply by</span><input type="date" value={d.deadline} onChange={(e) => up({ deadline: e.target.value })} className={input} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
          <span className="flex items-center gap-2 text-sm">Length <Seg label="Length in weeks" value={String(d.weeks) as "4"} options={(["4", "8", "12", "24"] as const).map((w) => [w as "4", `${w} weeks`])} onChange={(v) => up({ weeks: Number(v) })} /></span>
          <label className="flex items-center gap-2 text-sm">Hours a week <input type="number" min={5} max={48} value={d.hours} onChange={(e) => up({ hours: Number(e.target.value) || 0 })} className="h-9 w-20 rounded-md border border-input bg-card px-2 text-right" /></label>
        </div>
      </WizardField>}

      {reveal(5) && <WizardField id="seats" label="How many interns?">
        <div className="inline-flex items-center gap-3 rounded-lg border border-card-border bg-card p-1.5">
          <button type="button" aria-label="Fewer" onClick={() => up({ seats: Math.max(1, d.seats - 1) })} className="grid size-9 place-items-center rounded-md hover:bg-quiet-hover"><Minus className="size-4" /></button>
          <span className="w-8 text-center text-lg font-semibold tabular-nums">{d.seats}</span>
          <button type="button" aria-label="More" onClick={() => up({ seats: Math.min(50, d.seats + 1) })} className="grid size-9 place-items-center rounded-md hover:bg-quiet-hover"><Plus className="size-4" /></button>
        </div>
      </WizardField>}

      {reveal(6) && <WizardField id="pay" label="Is it paid?">
        <div className="grid grid-cols-2 gap-2 sm:max-w-sm">{([["paid", "Paid"], ["unpaid", "Unpaid"]] as const).map(([v, l]) => <Choice key={v} on={d.paid === v} onClick={() => up({ paid: v })} className="text-center text-sm font-medium">{l}</Choice>)}</div>
        {d.paid === "paid" && <div className="flex flex-wrap items-center gap-3 pt-2"><input value={d.amount} onChange={(e) => up({ amount: e.target.value.replace(/[^\d-]/g, "") })} inputMode="numeric" placeholder="e.g. 250" aria-label="Amount in JOD" className={cn(input, "w-36")} /><span className="text-sm">JOD</span><Seg label="Per" value={d.payPeriod} options={[["month", "per month"], ["total", "in total"]]} onChange={(v) => up({ payPeriod: v })} /></div>}
        {d.paid && <div className="flex flex-wrap items-center gap-3 pt-3 text-sm">A job after the internship? <Seg label="Job after the internship" value={d.jobChance} options={[["yes", "Yes"], ["maybe", "Maybe"], ["no", "No"]]} onChange={(v) => up({ jobChance: v })} /></div>}
      </WizardField>}

      {reveal(7) && <WizardField id="about" label="Tell students about it">
        <label className="block space-y-1"><span className="flex justify-between text-xs text-muted-foreground"><span>Short summary (shown on the card)</span><span className={cn(d.summary.length > 150 && "text-danger")}>{d.summary.length}/150</span></span><input value={d.summary} onChange={(e) => up({ summary: e.target.value })} className={input} /></label>
        <label className="block space-y-1 pt-2"><span className="text-xs text-muted-foreground">Description. Try to say what they will do, with whom, and what they will learn.</span><textarea value={d.description} onChange={(e) => up({ description: e.target.value })} rows={5} className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></label>
      </WizardField>}
    </div>
  );

  // ── Step 2: what should they know?
  const { mine, others } = skillsForTrack(d.tracks);
  const e2: StepError[] = d.skills.length + d.soft.length === 0 ? [{ field: "skills", message: "Add at least one skill" }] : [];
  const levelText = (id: string, level: Level) => (t.skills.find((s) => s.id === id)?.ownLevels as { en: string }[] | undefined)?.[MIN[level] - 1]?.en ?? field?.levels[MIN[level] - 1]?.en;
  const step2 = () => (
    <div className="space-y-8">
      <WizardField id="skills" label="Technical skills">
        <ul className="space-y-2">
          {d.skills.map((s) => (
            <li key={s.id} className="space-y-3 rounded-lg border border-card-border bg-card p-4">
              <div className="flex items-center gap-2"><span className="flex-1 font-semibold">{skillName(s.id)}</span>
                <button type="button" aria-label={`Remove ${skillName(s.id)}`} onClick={() => up({ skills: d.skills.filter((x) => x.id !== s.id) })} className="grid size-8 place-items-center rounded-md hover:bg-quiet-hover"><X className="size-4" /></button></div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
                <span className="flex items-center gap-2"><span className="w-20 text-muted-foreground">Level</span><Seg label="Level" value={s.level} options={LEVELS} onChange={(v) => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, level: v } : x)) })} /></span>
                <span className="flex items-center gap-2"><span className="w-20 text-muted-foreground">Importance</span><Seg label="Importance" value={s.imp} options={IMPS} onChange={(v) => up({ skills: d.skills.map((x) => (x.id === s.id ? { ...x, imp: v } : x)) })} /></span>
              </div>
              {levelText(s.id, s.level) && <p className="text-xs text-muted-foreground">“{levelText(s.id, s.level)}”</p>}
              {rarePct(s.id, s.level) < 10 && <p className="flex items-center gap-1.5 text-xs text-status-waiting"><Lightbulb className="size-3.5" />{skillName(s.id)} {s.level}: only {rarePct(s.id, s.level)}% of students have it. It may reduce applicants.</p>}
            </li>
          ))}
        </ul>
        <div className="space-y-2 pt-2">
          <label className="flex h-11 items-center gap-2 rounded-md border border-input bg-card px-3 focus-within:border-signal"><Search className="size-4 text-muted-foreground" /><input value={skillQ} onChange={(e) => setSkillQ(e.target.value)} placeholder="Search any skill" aria-label="Search skills" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
          {!skillQ && mine.length > 0 && <p className="text-xs text-muted-foreground">Most requested for your tracks</p>}
          <div className="flex flex-wrap gap-2">{[...mine, ...(skillQ ? others : [])].filter((s) => matches(skillQ, s) && !d.skills.some((x) => x.id === s.id)).slice(0, 16).map((s) => (
            <button key={s.id} type="button" onClick={() => up({ skills: [...d.skills, { id: s.id, level: "working", imp: "important" }] })} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-sm hover:bg-quiet-hover"><Plus className="size-3.5" />{s.name}</button>))}</div>
        </div>
      </WizardField>

      <WizardField id="soft" label="Soft skills" hint="· most good roles use 3 to 6">
        {d.soft.length > 0 && <ul className="space-y-2">{d.soft.map((s) => (
          <li key={s.skill} className="space-y-3 rounded-lg border border-card-border bg-card p-4">
            <div className="flex items-center gap-2"><span className="flex-1 font-semibold">{s.skill}</span><button type="button" aria-label={`Remove ${s.skill}`} onClick={() => up({ soft: d.soft.filter((x) => x.skill !== s.skill) })} className="grid size-8 place-items-center rounded-md hover:bg-quiet-hover"><X className="size-4" /></button></div>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
              <span className="flex items-center gap-2"><span className="w-20 text-muted-foreground">Level</span><Seg label="Level" value={s.level} options={SOFT_LEVELS} onChange={(v) => up({ soft: d.soft.map((x) => (x.skill === s.skill ? { ...x, level: v } : x)) })} /></span>
              <span className="flex items-center gap-2"><span className="w-20 text-muted-foreground">Importance</span><Seg label="Importance" value={s.imp} options={IMPS} onChange={(v) => up({ soft: d.soft.map((x) => (x.skill === s.skill ? { ...x, imp: v } : x)) })} /></span>
            </div>
          </li>))}</ul>}
        <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">{SOFT_SKILL_GROUPS.map((g) => (
          <div key={g.group}><p className="mb-1.5 text-xs text-muted-foreground">{g.group}</p><div className="flex flex-wrap gap-1.5">{g.skills.filter((s) => !d.soft.some((x) => x.skill === s)).map((s) => (
            <button key={s} type="button" onClick={() => up({ soft: [...d.soft, { skill: s, level: "strong", imp: "important" }] })} className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1.5 text-sm hover:bg-quiet-hover"><Plus className="size-3.5" />{s}</button>))}</div></div>))}</div>
        {d.soft.length > 8 && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{d.soft.length} soft skills spread the weight thin. 3 to 6 gives a clearer match.</p>}
      </WizardField>

      {d.skills.length + d.soft.length > 0 && ![...d.skills, ...d.soft].some((s) => s.imp === "essential") && <p className="flex items-start gap-2 rounded-md bg-status-waiting-bg p-3 text-sm text-status-waiting"><Lightbulb className="mt-0.5 size-4 shrink-0" />No skill is Essential. Students who are weak in your main skill could still get a high match.</p>}

      <WizardField id="interests" label="Interests" optional hint={d.interestsTouched ? undefined : `· we suggested ${suggestedInterests.length} from your skills`}>
        <p className="text-xs text-muted-foreground">They don't change the match. They help students find your opportunity.</p>
        <div className="flex flex-wrap gap-2 pt-1">{t.interests.filter((i) => d.tracks.length === 0 || i.tracks.some((x) => d.tracks.includes(x)) || interests.includes(i.id)).map((i) => { const on = interests.includes(i.id); return (
          <button key={i.id} type="button" aria-pressed={on} onClick={() => up({ interestsTouched: true, interests: on ? interests.filter((x) => x !== i.id) : [...interests, i.id] })} className={cn("rounded-full px-3 py-1.5 text-sm", on ? "bg-signal-tint font-medium text-signal ring-1 ring-signal" : "bg-muted hover:bg-quiet-hover")}>{on && <Check className="mr-1 inline size-3.5" />}{i.name}</button>); })}</div>
      </WizardField>
    </div>
  );

  // ── Step 3: who should see it?
  const e3: StepError[] = [
    !d.supervisor.trim() && { field: "supervisor", message: "Write who will supervise the intern" },
    !d.learn.trim() && { field: "learn", message: "Write what the intern will learn" },
  ].filter(Boolean) as StepError[];
  const tech = role.technical;
  const step3 = () => (
    <div className="space-y-8">
      <section className="rounded-xl border border-card-border bg-card p-5">
        <p className="flex items-center gap-2 text-lg"><Users className="size-5 text-signal" /><b className="tabular-nums">{count.atThreshold}</b> students fit this opportunity</p>
        <div className="mt-3 flex h-10 items-end gap-1" aria-hidden="true">{[count.pool - count.at60, count.at60 - count.at70, count.at70 - count.at80, count.at80].map((n, i) => <span key={i} className={cn("flex-1 rounded-t", i === 3 ? "bg-signal" : "bg-signal/40")} style={{ height: `${Math.max(6, (n / Math.max(1, count.pool)) * 100)}%` }} />)}</div>
        <p className="mt-2 text-sm text-muted-foreground">{count.at80} of them are above 80%.</p>
        {count.atThreshold < d.seats * 3 ? <p className="mt-2 flex items-center gap-2 text-sm text-status-waiting"><AlertTriangle className="size-4" />Few students for {d.seats} seat{d.seats > 1 ? "s" : ""}. Try a wider reach or lower levels.</p>
          : <p className="mt-2 text-sm text-status-positive">Enough to expect applicants.</p>}
      </section>

      <WizardField id="weight" label="What matters more for this role?">
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">{WEIGHTS.map((w) => <Choice key={w.id} on={d.weight === w.id} onClick={() => up({ weight: w.id })}><span className="block text-sm font-semibold">{w.id === "smart" && "⭐ "}{w.label}</span><span className="text-xs text-muted-foreground">{w.text}</span></Choice>)}</div>
        {d.weight === "custom" && <div className="flex items-center gap-4 pt-3"><span className="w-28 text-sm">Technical <b className="tabular-nums">{d.customTech}%</b></span>
          <input type="range" min={20} max={80} step={5} value={d.customTech} onChange={(e) => up({ customTech: Number(e.target.value) })} aria-label="Technical versus soft skills" className="flex-1 accent-[var(--signal)]" />
          <span className="w-24 text-right text-sm">Soft <b className="tabular-nums">{100 - d.customTech}%</b></span>
          <button type="button" onClick={() => up({ weight: "smart" })} className="text-sm underline underline-offset-2">Back to Smart</button></div>}
        <p className="pt-2 text-sm text-muted-foreground">Result: technical {tech}% · soft {100 - tech}%</p>
      </WizardField>

      <WizardField id="reach" label="How close must a student be to see it?">
        <div className="grid gap-2 sm:grid-cols-3">{REACHES.map((r) => <Choice key={r.id} on={d.reach === r.id} onClick={() => up({ reach: r.id })}><span className="block text-sm font-semibold">{r.id === "balanced" && "⭐ "}{r.label}</span><span className="text-xs text-muted-foreground">{r.text} · reaches {reachCount(r.id)}</span></Choice>)}</div>
        <p className="pt-1 text-xs text-muted-foreground">Students below it don't see the opportunity in their matches, but can still apply if they find it.</p>
      </WizardField>

      <div className="space-y-5 rounded-xl border border-card-border bg-card p-5">
        <p className="text-sm font-semibold">Training details <span className="font-normal text-muted-foreground">· opportunities with these get more applicants</span></p>
        <WizardField id="supervisor" label="Who will supervise the intern?"><input value={d.supervisor} onChange={(e) => up({ supervisor: e.target.value })} placeholder="Name and role, e.g. Omar Saleh, Senior Engineer" className={input} /></WizardField>
        <WizardField id="learn" label="What will the intern learn?"><textarea value={d.learn} onChange={(e) => up({ learn: e.target.value })} rows={2} placeholder="One or two sentences" className="w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></WizardField>
        <details className="group"><summary className="cursor-pointer text-sm underline underline-offset-2">Add the phases (optional)</summary>
          <textarea value={d.phases} onChange={(e) => up({ phases: e.target.value })} rows={3} placeholder="e.g. Weeks 1-2 onboarding, 3-10 features, 11-12 demo" aria-label="Phases" className="mt-2 w-full rounded-md border border-input bg-card p-3 text-sm outline-none focus:border-signal" /></details>
      </div>
    </div>
  );

  // ── Preview (side on desktop) and Step 4: review
  const Preview = () => (
    <article className="rounded-xl border border-card-border bg-card p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preview</p>
      <h3 className="mt-2 text-lg font-bold">{d.title || "Opportunity title"}</h3>
      <p className="text-sm text-muted-foreground">Stellar Cloud · {d.mode ? (d.mode === "Online" ? "Remote" : `${d.mode}${d.city ? `, ${d.city}` : ""}`) : "Work mode"}</p>
      <p className="mt-3 text-sm">{d.summary || "Your short summary appears here."}</p>
      <p className="mt-3 text-xs text-muted-foreground">{d.weeks} weeks · {d.hours} h/week{d.paid === "paid" && d.amount ? ` · ${d.amount} JOD ${d.payPeriod === "month" ? "/ month" : "total"}` : d.paid === "unpaid" ? " · Unpaid" : ""}</p>
      {(d.skills.length > 0 || d.soft.length > 0) && <div className="mt-3 flex flex-wrap gap-1.5">{[...d.skills.map((s) => skillName(s.id)), ...d.soft.map((s) => s.skill)].slice(0, 6).map((n) => <span key={n} className="rounded-full bg-muted px-2.5 py-0.5 text-xs">{n}</span>)}</div>}
    </article>
  );
  const goRef = useRef<((n: number) => void) | null>(null);
  const goStep = (n: number) => goRef.current?.(n);
  const Section = ({ title, step, children }: { title: string; step: number; children: React.ReactNode }) => (
    <section className="rounded-lg border border-card-border bg-card p-4"><div className="mb-2 flex items-center justify-between"><h3 className="font-semibold">{title}</h3><button type="button" onClick={() => goStep(step)} className="inline-flex items-center gap-1 text-sm underline underline-offset-2"><Pencil className="size-3.5" />Edit</button></div><div className="space-y-1 text-sm text-muted-foreground">{children}</div></section>
  );
  const step4 = () => (
    <div className="space-y-4">
      <div className="lg:hidden"><Preview /></div>
      <Section title="The opportunity" step={0}><p>{d.title} · {d.seats} seat{d.seats > 1 ? "s" : ""} · {d.mode === "Online" ? "Remote" : `${d.mode}${d.city ? `, ${d.city}` : ""}`}</p><p>Starts {fmtDate(d.start)} · {d.weeks} weeks · {d.hours} h/week · apply by {fmtDate(d.deadline)}</p><p>{WHO.find((w) => w.id === d.who)?.label} · {d.paid === "paid" ? `Paid, ${d.amount} JOD ${d.payPeriod === "month" ? "/ month" : "total"}` : "Unpaid"} · job after: {d.jobChance}</p></Section>
      <Section title="Skills" step={1}><p>{d.skills.map((s) => `${skillName(s.id)} (${s.level}, ${s.imp})`).join(" · ") || "No technical skills"}</p><p>{d.soft.map((s) => `${s.skill} (${s.level}, ${s.imp})`).join(" · ") || "No soft skills"}</p></Section>
      <Section title="Who sees it" step={2}><p>{WEIGHTS.find((w) => w.id === d.weight)?.label} (technical {tech}% · soft {100 - tech}%) · {REACHES.find((r) => r.id === d.reach)?.label} reach · {count.atThreshold} students</p><p>Supervisor: {d.supervisor || "—"}</p></Section>
    </div>
  );

  const steps: WizardStep[] = [
    { id: "what", title: "The opportunity", hint: "One question at a time. Students see this first.", errors: e1, render: step1 },
    { id: "skills", title: "What they should know", hint: "Choose skills, then say how strong and how important each one is.", errors: e2, render: step2 },
    { id: "who", title: "Who should see it", hint: "We set good defaults. Change them only if you want to.", errors: e3, render: step3 },
    { id: "review", title: "Review and publish", render: step4 },
  ];

  const save = async (publish: boolean) => {
    setSaving(true);
    if (apiEnabled) {
      try { await api("/company/opportunities", { method: "POST", body: { ...role, start: role.start || undefined, deadline: role.deadline || undefined, amount: role.amount || undefined, supervisor: role.supervisor || undefined, phases: role.phases || undefined, learn: role.learn || undefined, soft: d.soft.map((s, i) => ({ skill: s.skill, share: role.soft[i].share, target: s.level })), publish } }); }
      catch (e) { setSaving(false); toast.error(`Not saved: ${(e as Error).message}`); return false; }
    }
    try { const list = JSON.parse(localStorage.getItem("matchline-company-new-roles") ?? "[]"); localStorage.setItem("matchline-company-new-roles", JSON.stringify([{ ...role, status: publish ? "Active" : "Draft", postedFrom: past?.draft.title, at: new Date().toISOString() }, ...list])); } catch { /* storage blocked */ }
    clear(); try { localStorage.removeItem(`${KEY}:step`); } catch { /* storage blocked */ }
    setSaving(false);
    return true;
  };

  if (published) return (
    <section className="mx-auto mt-6 max-w-xl rounded-2xl border border-card-border bg-card p-10 text-center shadow-soft">
      <span className="mx-auto grid size-16 place-items-center rounded-full bg-status-positive-bg text-status-positive"><Check className="size-8" /></span>
      <h1 className="mt-5 text-3xl font-bold">Your opportunity is live 🎉</h1>
      <p className="mt-2 text-muted-foreground">{published} can now be seen by {count.atThreshold} students.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3"><Button onClick={() => navigate("/company/opportunities")}>View opportunities</Button><Button variant="secondary" onClick={() => { setPublished(null); navigate("/company/opportunities/create"); }}>Create another</Button></div>
    </section>
  );

  return (
    <>
      <StepWizard storageKey={KEY} steps={steps} finishLabel="Publish" saving={saving} onFinish={() => setConfirmOpen(true)} onExit={() => setExitOpen(true)} aside={<Preview />} goRef={goRef} />
      <CenterDialog open={confirmOpen} onOpenChange={setConfirmOpen} title="Publish this opportunity?"
        footer={<><Button variant="quiet" onClick={() => setConfirmOpen(false)}>Not yet</Button><Button loading={saving} onClick={async () => { if (await save(true)) { setConfirmOpen(false); setPublished(d.title || "Your opportunity"); } }}>Publish</Button></>}>
        <p className="text-sm">It will reach <b>{count.atThreshold}</b> students who fit it. You can edit it later.</p>
      </CenterDialog>
      <CenterDialog open={exitOpen} onOpenChange={setExitOpen} title="Leave this page?"
        footer={<><Button variant="quiet" onClick={() => { clear(); try { localStorage.removeItem(`${KEY}:step`); } catch { /* storage blocked */ } navigate("/company/opportunities"); }}>Discard</Button><Button onClick={async () => { if (await save(false)) { toast.success("Saved as a draft"); navigate("/company/opportunities"); } }}>Save as draft and leave</Button></>}>
        <p className="text-sm">Your answers are saved on this device. Save them as a draft to finish later.</p>
      </CenterDialog>
    </>
  );
}
