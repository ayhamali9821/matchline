import { SOFT_SKILLS } from "./softSkills";
import { getTaxonomy } from "./taxonomy";

// Matching preview for companies (plan V2 company 3; BACKEND_HANDOFF.md section 5).
// The backend owns the real formula. This mirrors its agreed shape so the create form can show a
// live count: two-level weights (technical vs soft = 100, then split per skill), minimum levels,
// Required skills weigh more than Preferred, verified levels count more than self-rated ones.

export interface DraftSkill { id: string; min: number; required: boolean; share: number }
export interface DraftSoft { skill: string; share: number }
export interface MatchDraft { tracks: string[]; who: "university" | "students_graduates" | "anyone"; technical: number; skills: DraftSkill[]; soft: DraftSoft[] }

export interface PoolStudent { id: string; track: string; type: "University student" | "Recent graduate" | "Course learner" | "Career switcher"; verified: boolean; skills: Record<string, { level: number; verified: boolean }>; soft: Record<string, number> }

// A deterministic demo pool shaped like the backend's student index (about 400 students).
function rand(seed: number) { let x = seed; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
let POOL: PoolStudent[] | null = null;
export function studentPool(): PoolStudent[] {
  if (POOL) return POOL;
  const t = getTaxonomy(); const r = rand(42);
  const types: PoolStudent["type"][] = ["University student", "University student", "University student", "Recent graduate", "Course learner", "Career switcher"];
  POOL = Array.from({ length: 400 }, (_, i) => {
    const track = t.tracks[Math.floor(r() * t.tracks.length)].id;
    const mine = t.skills.filter((s) => s.tracks.includes(track));
    const skills: PoolStudent["skills"] = {};
    for (const s of mine) if (r() < 0.75) skills[s.id] = { level: Math.max(1, Math.min(10, Math.round(3 + r() * 6))), verified: r() < 0.35 };
    const soft = Object.fromEntries(SOFT_SKILLS.map((k) => [k, Math.round(45 + r() * 50)]));
    const type = types[Math.floor(r() * types.length)];
    return { id: `p${i}`, track, type, verified: type === "University student" && r() < 0.6, skills, soft };
  });
  return POOL;
}

/** Match % of one student for a draft role (0-100). */
export function matchScore(st: PoolStudent, d: MatchDraft): number {
  const techTotal = d.skills.reduce((n, s) => n + s.share, 0) || 1;
  let tech = 0;
  for (const s of d.skills) {
    const have = st.skills[s.id];
    let fit = 0;
    if (have) {
      const lvl = have.verified ? have.level : have.level - 0.5; // verified counts more
      fit = lvl >= s.min ? 1 : Math.max(0, 1 - (s.min - lvl) / (s.required ? 3 : 5));
    } else fit = s.required ? 0 : 0.3;
    tech += (s.share / techTotal) * fit;
  }
  const softTotal = d.soft.reduce((n, s) => n + s.share, 0) || 1;
  let soft = 0;
  for (const s of d.soft) soft += (s.share / softTotal) * Math.min(1, (st.soft[s.skill] ?? 50) / 85);
  if (!d.soft.length) soft = 1;
  if (!d.skills.length) tech = 1;
  const trackBonus = d.tracks.length === 0 || d.tracks.includes(st.track) ? 1 : 0.85;
  return Math.round(((d.technical / 100) * tech + ((100 - d.technical) / 100) * soft) * 100 * trackBonus);
}

export function eligible(st: PoolStudent, who: MatchDraft["who"]) {
  if (who === "university") return st.type === "University student" && st.verified;
  if (who === "students_graduates") return st.type === "University student" || st.type === "Recent graduate";
  return true;
}

/** How many students reach each threshold (the backend's live count endpoint). */
export function liveCount(d: MatchDraft, threshold: number) {
  const scores = studentPool().filter((s) => eligible(s, d.who)).map((s) => matchScore(s, d));
  const at = (x: number) => scores.filter((v) => v >= x).length;
  return { atThreshold: at(threshold), at60: at(60), at70: at(70), at80: at(80), pool: scores.length };
}
