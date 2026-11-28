import React, { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform, useMotionValueEvent } from "motion/react";
import { Briefcase, Check, FileText, GripVertical } from "lucide-react";
import { MatchScore } from "../ui/MatchScore";
import { SkillChips } from "../ui/SkillChip";
import { Badge } from "../ui/Badge";
import { InitialsAvatar } from "../ui/InitialsAvatar";
import { cn } from "../../utils/cn";

const panel = "rounded-lg border border-card-border bg-card shadow-soft";

// ── B3 "Skill cloud": faint words drift; the ones near the cursor become signal chips ──
export function WordCloud({ words, label }: { words: string[]; label: string }) {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const spots = useMemo(
    () => words.map((w, i) => ({
      w,
      left: 6 + ((i * 37) % 80),
      top: 8 + ((i * 53) % 78),
      dur: 7 + (i % 5),
      dy: i % 2 ? 6 : -6,
    })),
    [words]
  );
  const near = (el: HTMLElement | null) => {
    if (!pointer || !el || !box.current) return false;
    const r = el.getBoundingClientRect();
    const b = box.current.getBoundingClientRect();
    return Math.hypot(r.left + r.width / 2 - b.left - pointer.x, r.top + r.height / 2 - b.top - pointer.y) < 90;
  };
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  return (
    <div
      ref={box}
      role="img"
      aria-label={label}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !box.current) return;
        const b = box.current.getBoundingClientRect();
        setPointer({ x: e.clientX - b.left, y: e.clientY - b.top });
      }}
      onPointerLeave={() => setPointer(null)}
      className={cn(panel, "relative h-80 overflow-hidden")}
    >
      {spots.map((s, i) => {
        const on = near(refs.current[i]);
        return (
          <motion.span
            key={s.w}
            ref={(el) => { refs.current[i] = el; }}
            className={cn(
              "absolute whitespace-nowrap rounded-sm px-2 py-0.5 text-sm transition-colors duration-[var(--dur-m3-hover)]",
              on ? "bg-signal text-on-signal" : "text-muted-foreground"
            )}
            style={{ left: `${s.left}%`, top: `${s.top}%` }}
            animate={reduce ? undefined : { y: [0, s.dy, 0] }}
            transition={reduce ? undefined : { duration: s.dur, repeat: Infinity, ease: "easeInOut" }}
          >
            {s.w}
          </motion.span>
        );
      })}
    </div>
  );
}

// ── "Horizon stepper": the steps sit on a line and switch on with scroll ──
export function HorizonStepper({ steps }: { steps: { title: string; text: string }[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 85%", "end 45%"] });
  const fill = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const [active, setActive] = useState(reduce ? steps.length : 0);
  useMotionValueEvent(scrollYProgress, "change", (v) => { if (!reduce) setActive(Math.ceil(v * steps.length)); });
  return (
    <ol ref={ref} className={cn(panel, "relative space-y-6 p-6")}>
      <div aria-hidden="true" className="absolute bottom-10 left-[2.2rem] top-10 w-px bg-divider" />
      <motion.div aria-hidden="true" className="absolute bottom-10 left-[2.2rem] top-10 w-0.5 origin-top bg-brand-accent" style={reduce ? undefined : { scaleY: fill }} />
      {steps.map((s, i) => {
        const on = i < active;
        return (
          <li key={s.title} className="relative grid grid-cols-[2rem_1fr] gap-4">
            <span className={cn("relative z-10 grid size-6 place-items-center rounded-full border-2 text-xs font-semibold tabular-nums transition-colors", on ? "border-brand-accent bg-brand-accent text-on-signal" : "border-divider bg-card text-muted-foreground")}>
              {on ? <Check className="size-3.5" aria-hidden="true" /> : i + 1}
            </span>
            <div>
              <h3 className="font-semibold">{s.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// ── "CV ↔ Profile": drag the divider between an empty CV and a full Matchline profile ──
export function CvVersusProfile() {
  const [pos, setPos] = useState(45);
  return (
    <div className={cn(panel, "relative flex h-[22rem] select-none overflow-hidden")}>
      {/* Traditional CV: anchored to the left edge */}
      <div className="h-full shrink-0 overflow-hidden border-r border-divider" style={{ width: `${pos}%` }}>
        <div className="w-80 p-6">
          <div className="flex items-center gap-2 text-muted-foreground"><FileText className="size-5" aria-hidden="true" /><span className="font-semibold text-foreground">Traditional CV</span></div>
          <div className="mt-6 space-y-4">
            {["Work experience", "Internships", "References"].map((h) => (
              <div key={h}><div className="text-sm font-semibold">{h}</div><div className="mt-1 text-sm text-muted-foreground">Nothing to show yet</div></div>
            ))}
          </div>
        </div>
      </div>
      {/* Matchline profile: anchored to the right edge */}
      <div className="flex h-full min-w-0 flex-1 justify-end overflow-hidden">
        <div className="w-80 shrink-0 p-6">
          <div className="flex items-center gap-3">
            <InitialsAvatar name="Lina Haddad" />
            <div><div className="font-semibold">Lina Haddad</div><div className="text-sm text-muted-foreground">Computer Science · 2nd year</div></div>
          </div>
          <p className="mt-4 text-sm font-semibold">Skills from the assessment</p>
          <SkillChips className="mt-2" matched={["React", "JavaScript", "Teamwork", "Problem solving"]} missing={[]} />
          <p className="mt-4 text-sm font-semibold">Interests</p>
          <div className="mt-2 flex flex-wrap gap-1.5">{["Web apps", "Accessibility", "Education"].map((x) => <Badge key={x} variant="status-neutral">{x}</Badge>)}</div>
          <div className="mt-4 flex items-center gap-3"><MatchScore score={86} size="sm" /><span className="text-sm text-muted-foreground">Frontend Intern, BrightLabs</span></div>
        </div>
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-brand-accent" style={{ left: `${pos}%` }}>
        <span className="absolute left-1/2 top-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-md bg-brand-accent text-on-signal"><GripVertical className="size-4" /></span>
      </div>
      <input
        type="range" min={15} max={85} value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        aria-label="Compare a traditional CV with a Matchline profile"
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

// ── "Score breakdown": toggle skills; the score and its reason update ──
const ROLE_SKILLS = [
  { s: "React", w: 30 }, { s: "TypeScript", w: 25 }, { s: "Teamwork", w: 15 },
  { s: "SQL", w: 15 }, { s: "Testing", w: 10 }, { s: "Communication", w: 5 },
];
export function ScoreBreakdown() {
  const [have, setHave] = useState<string[]>(["React", "TypeScript", "Teamwork", "Communication"]);
  const score = ROLE_SKILLS.reduce((a, r) => a + (have.includes(r.s) ? r.w : 0), 0);
  const matched = ROLE_SKILLS.filter((r) => have.includes(r.s)).map((r) => r.s);
  const missing = ROLE_SKILLS.filter((r) => !have.includes(r.s)).map((r) => r.s);
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const reason = [matched.length && `${list(matched)} ${matched.length === 1 ? "matches" : "match"}.`, missing.length && `${list(missing)} ${missing.length === 1 ? "is" : "are"} missing.`].filter(Boolean).join(" ");
  return (
    <div className={cn(panel, "p-6")}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground"><Briefcase className="size-4 text-signal" aria-hidden="true" />Skills for <b className="font-medium text-foreground">Frontend Engineering Intern</b></div>
          <p className="mt-3 max-w-[34ch] text-sm" aria-live="polite">{reason || "Pick the skills you have."}</p>
        </div>
        <MatchScore score={score} size="lg" />
      </div>
      <p className="mt-6 text-sm font-semibold">Try it: which of these do you have?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {ROLE_SKILLS.map(({ s }) => {
          const on = have.includes(s);
          return (
            <button key={s} type="button" aria-pressed={on}
              onClick={() => setHave((h) => (on ? h.filter((x) => x !== s) : [...h, s]))}
              className={cn("inline-flex items-center gap-1 rounded-sm border px-2.5 py-1 text-sm", on ? "border-signal bg-signal text-on-signal" : "border-dashed border-input text-muted-foreground hover:text-foreground")}>
              {on ? <Check className="size-3.5" aria-hidden="true" /> : <span aria-hidden="true">+</span>}{s}
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Each skill counts by how much the role needs it. Example weights, for illustration.</p>
    </div>
  );
}

// ── Status rail (calm): the same words and colours as inside the product ──
export function StatusRail() {
  const steps: [string, Parameters<typeof Badge>[0]["variant"]][] = [
    ["Applied", "status-neutral"], ["Shortlisted", "status-progress"], ["Interview", "status-progress"],
    ["Matched", "status-progress"], ["In training", "status-positive"],
  ];
  return (
    <div className={cn(panel, "p-6")}>
      <ol className="flex flex-wrap items-center gap-2">
        {steps.map(([s, v], i) => (
          <li key={s} className="flex items-center gap-2">
            <Badge variant={v} className="px-2.5 py-1 text-sm">{s}</Badge>
            {i < steps.length - 1 && <span aria-hidden="true" className="h-px w-4 bg-divider" />}
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-muted-foreground">Students can apply to several roles and attend several interviews. Only <b className="font-medium text-foreground">In training</b> pauses new applications and hides them from company search.</p>
    </div>
  );
}

// ── Company preview (calm): one candidate as a company sees it ──
export function CandidatePreview() {
  return (
    <div className={cn(panel, "space-y-4 p-6")}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <InitialsAvatar name="Omar Khalil" />
          <div><div className="font-semibold">Omar Khalil</div><div className="text-sm text-muted-foreground">Software Engineering · JUST · 2026</div></div>
        </div>
        <MatchScore score={91} size="sm" />
      </div>
      <div className="flex items-center gap-1 text-sm text-muted-foreground"><Briefcase className="size-4 text-signal" aria-hidden="true" />Skills for <b className="font-medium text-foreground">Backend Systems Intern</b></div>
      <SkillChips matched={["Node.js", "APIs", "Teamwork"]} missing={["Docker"]} />
      <div className="flex flex-wrap gap-1.5"><Badge variant="status-positive">Available now</Badge><Badge variant="status-neutral">Amman</Badge><Badge variant="status-neutral">Profile 94%</Badge></div>
    </div>
  );
}
