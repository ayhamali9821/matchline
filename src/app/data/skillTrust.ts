import { useSyncExternalStore } from "react";
import { MOCK_TODAY, daysBetween } from "./opportunityDetails";
import { getLimit } from "./config";
import { needsProof } from "./taxonomy";
import { pushSkills } from "../api/sync";

// Skill trust (plan/FRONTEND_PLAN_V2.md ground rule 6, student 4b; BACKEND_HANDOFF.md section 4).
// Students can only raise a skill, one step at a time, with a description; companies lower it.
// The backend enforces these rules; the frontend explains them using the same checks.

export interface SkillChange {
  at: string; from: number; to: number;
  by: "student" | "company" | "admin";
  who?: string;           // company name when by = company
  description?: string;   // the student's raise description, shown to companies
  interviewId?: string;
}

export interface StudentSkill {
  skillId: string;
  self: number;               // the student's own level, 1-10
  verified: number | null;    // the level companies confirmed
  verifiedBy: number;         // how many companies confirmed it
  verifiedInTraining?: boolean;
  evidence: string[];
  strikes: number;
  locked: boolean;
  cooldownUntil?: string;     // after a raise
  lockedUntil?: string;       // after a company lowered it
  history: SkillChange[];
}

export type TrustLabel = "self" | "verified" | "training" | "lowered";
export function trustOf(s: StudentSkill): TrustLabel {
  if (s.verifiedInTraining) return "training";
  if (s.verified !== null && s.verified < s.self) return "lowered";
  if (s.verified !== null) return "verified";
  return "self";
}

// Demo data for the signed-in student (Alex Chen, Computer Science) and the upcoming interview.
const SEED: StudentSkill[] = [
  { skillId: "react", self: 7, verified: 6, verifiedBy: 1, evidence: [], strikes: 1, locked: false, lockedUntil: "2026-05-20",
    history: [{ at: "2026-03-02", from: 0, to: 7, by: "student" }, { at: "2026-05-13", from: 7, to: 6, by: "company", who: "DataPulse", interviewId: "i-old" }] },
  { skillId: "js", self: 8, verified: 8, verifiedBy: 2, evidence: ["github.com/alexchen/shop-dashboard"], strikes: 0, locked: false,
    history: [{ at: "2026-03-02", from: 0, to: 7, by: "student" }, { at: "2026-04-10", from: 7, to: 8, by: "student", description: "Built a full dashboard with routing, auth and tests for my graduation project." }] },
  { skillId: "ts", self: 5, verified: null, verifiedBy: 0, evidence: [], strikes: 0, locked: false, cooldownUntil: "2026-05-21",
    history: [{ at: "2026-03-02", from: 0, to: 4, by: "student" }, { at: "2026-05-14", from: 4, to: 5, by: "student", description: "Moved my course project to TypeScript with strict mode." }] },
  { skillId: "node", self: 4, verified: null, verifiedBy: 0, evidence: [], strikes: 0, locked: false, history: [{ at: "2026-03-02", from: 0, to: 4, by: "student" }] },
  { skillId: "sql", self: 5, verified: 5, verifiedBy: 1, evidence: [], strikes: 0, locked: false, history: [{ at: "2026-03-02", from: 0, to: 5, by: "student" }] },
  { skillId: "py", self: 7, verified: 5, verifiedBy: 3, evidence: [], strikes: 3, locked: true,
    history: [{ at: "2026-02-01", from: 0, to: 6, by: "student" }, { at: "2026-02-20", from: 6, to: 5, by: "company", who: "TechNova" }, { at: "2026-03-01", from: 5, to: 6, by: "student", description: "Finished a data cleaning project with pandas." },
      { at: "2026-03-20", from: 6, to: 5, by: "company", who: "DataPulse" }, { at: "2026-04-02", from: 5, to: 7, by: "student", description: "Built a small API with FastAPI." }, { at: "2026-04-25", from: 7, to: 5, by: "company", who: "BrightLabs" }] },
];
/** Skills that upcoming interviews require, with the interview date (from the student's applications). */
const UPCOMING: { skillId: string; date: string; company: string }[] = [{ skillId: "sql", date: "2026-05-18", company: "Stellar Cloud" }];

const KEY = "matchline-skill-trust-v2";
let state: StudentSkill[] = (() => {
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (Array.isArray(raw)) return raw; } catch { /* storage blocked */ }
  return SEED;
})();
const subs = new Set<() => void>();
function set(next: StudentSkill[]) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
export function useSkillTrust() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}
export function resetSkillTrust() { set(SEED); }
export const getSkillTrust = () => state;

/** Add days to a YYYY-MM-DD date without time-zone shifts. */
export const addDays = (iso: string, n: number) => { const d = new Date(iso + "T12:00"); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const daysUntil = (iso: string) => daysBetween(MOCK_TODAY, iso.slice(0, 10));
const raisesThisWeek = () => state.flatMap((s) => s.history).filter((h) => h.by === "student" && h.from > 0 && daysBetween(h.at.slice(0, 10), MOCK_TODAY) < 7).length;

export type RaiseCheck = { ok: true; to: number } | { ok: false; reason: string; until?: string };

/** Can the student raise this skill now? Returns the next level, or why not and until when. */
export function canRaise(s: StudentSkill): RaiseCheck {
  if (s.locked) return { ok: false, reason: "This skill is locked after repeated lowered raises. Ask the admin to unlock it." };
  if (s.self >= 10) return { ok: false, reason: "This skill is already at 10." };
  if (s.lockedUntil && daysUntil(s.lockedUntil) > 0) return { ok: false, reason: "A company lowered this skill recently.", until: s.lockedUntil };
  if (s.cooldownUntil && daysUntil(s.cooldownUntil) > 0) return { ok: false, reason: "You raised this skill recently.", until: s.cooldownUntil };
  const soon = UPCOMING.find((u) => u.skillId === s.skillId && daysUntil(u.date) >= 0 && daysUntil(u.date) <= getLimit("skill.no_raise_before_interview_days"));
  if (soon) return { ok: false, reason: `Your ${soon.company} interview needs this skill. Companies see the profile you applied with.`, until: addDays(soon.date, 1) };
  if (raisesThisWeek() >= getLimit("skill.raises_per_week_max")) return { ok: false, reason: `You can raise ${getLimit("skill.raises_per_week_max")} skills per week.` };
  return { ok: true, to: Math.min(10, s.self + getLimit("skill.raise_step")) };
}

/** What a raise needs before it can be saved. */
export function raiseProblems(to: number, description: string, evidence: string[]): string[] {
  const out: string[] = [];
  const min = getLimit("skill.raise_description_min"), max = getLimit("skill.raise_description_max");
  const len = description.trim().length;
  if (len < min) out.push(`Describe what improved in at least ${min} characters.`);
  if (len > max) out.push(`Keep the description under ${max} characters.`);
  if (needsProof(to) && evidence.filter((e) => e.trim()).length === 0) out.push("Level 8 and above needs at least one proof link.");
  return out;
}

export function raiseSkill(skillId: string, description: string, evidence: string[]) {
  const s = state.find((x) => x.skillId === skillId);
  if (!s) return;
  const check = canRaise(s);
  if (!check.ok || raiseProblems(check.to, description, evidence).length) return;
  const until = addDays(MOCK_TODAY, getLimit("skill.raise_cooldown_days"));
  set(state.map((x) => x.skillId === skillId ? {
    ...x, self: check.to, evidence: evidence.filter((e) => e.trim()), cooldownUntil: until,
    history: [...x.history, { at: MOCK_TODAY, from: x.self, to: check.to, by: "student", description: description.trim() }],
  } : x));
  pushSkills(`/${skillId}/raise`, "POST", { description: description.trim(), evidence: evidence.filter((e) => e.trim()) });
}

/** Only skills no company has verified can be removed. */
export const canDelete = (s: StudentSkill) => s.verified === null;
export function addSkill(skillId: string, level: number, evidence: string[]) {
  if (state.some((s) => s.skillId === skillId)) return;
  set([...state, { skillId, self: level, verified: null, verifiedBy: 0, evidence, strikes: 0, locked: false, history: [{ at: MOCK_TODAY, from: 0, to: level, by: "student" }] }]);
  pushSkills("", "POST", { skillId, level, evidence: evidence.filter((e) => e.trim()) });
}
export function deleteSkill(skillId: string) {
  const s = state.find((x) => x.skillId === skillId);
  if (s && canDelete(s)) { set(state.filter((x) => x.skillId !== skillId)); pushSkills(`/${skillId}`, "DELETE"); }
}
/** Replace all skills with the backend's copy (API mode). */
export function replaceSkills(next: StudentSkill[]) { set(next); }
