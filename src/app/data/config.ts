import { useSyncExternalStore } from "react";

// Platform limits (plan/FRONTEND_PLAN_V2.md, phase 2; BACKEND_HANDOFF.md section 2).
// Every number the product enforces lives here, set by the admin on the Rules page.
// The UI and its messages read the live value; nothing else hard-codes these numbers.
// Three kinds: per plan (only "free" now), integrity (same for everyone, never sold),
// operations (same for everyone).

export type PlanId = "free";
export const PLANS: { id: PlanId; label: string }[] = [{ id: "free", label: "Free" }];

export type LimitGroup = "plan" | "integrity" | "operations";

export interface LimitDef {
  key: string;
  group: LimitGroup;
  label: string;
  unit: string;
  min: number;
  max: number;
  /** One value for every plan; plan limits use `perPlan` instead. */
  value?: number;
  perPlan?: Record<PlanId, number>;
}

const L = (key: string, group: LimitGroup, label: string, value: number, unit: string, min: number, max: number): LimitDef =>
  group === "plan" ? { key, group, label, unit, min, max, perPlan: { free: value } } : { key, group, label, unit, min, max, value };

export const DEFAULT_LIMITS: LimitDef[] = [
  // Per plan
  L("student.open_applications_max", "plan", "Open applications per student", 10, "applications", 1, 100),
  L("company.invites_per_week", "plan", "Invites per company per week", 20, "invites", 1, 500),
  L("company.open_roles_max", "plan", "Open roles per company", 5, "roles", 1, 100),
  L("company.saved_searches_max", "plan", "Saved searches per company", 5, "searches", 0, 50),
  // Integrity
  L("skill.raise_step", "integrity", "Levels a student can raise at once", 1, "level", 1, 3),
  L("skill.raise_cooldown_days", "integrity", "Wait after raising a skill", 7, "days", 1, 60),
  L("skill.lock_after_company_lower_days", "integrity", "Lock after a company lowers a skill", 7, "days", 1, 60),
  L("skill.raises_per_week_max", "integrity", "Skills a student can raise per week", 3, "skills", 1, 20),
  L("skill.no_raise_before_interview_days", "integrity", "No raise before an interview that needs the skill", 3, "days", 0, 14),
  L("skill.strikes_before_lock", "integrity", "Strikes before a skill locks", 3, "strikes", 1, 10),
  L("skill.raise_description_min", "integrity", "Raise description, shortest", 20, "characters", 5, 100),
  L("skill.raise_description_max", "integrity", "Raise description, longest", 200, "characters", 50, 1000),
  L("noshow.count", "integrity", "No-shows before a flag", 2, "no-shows", 1, 10),
  L("noshow.window_days", "integrity", "No-show window", 90, "days", 7, 365),
  L("company.new_weight", "integrity", "Starting weight of a new company", 0.75, "", 0.25, 1.5),
  // Operations
  L("deadline.reply_min_days", "operations", "Reply deadline, shortest a company can set", 3, "days", 1, 14),
  L("deadline.reply_max_days", "operations", "Reply deadline, longest a company can set", 5, "days", 1, 30),
  L("feedback.window_days", "operations", "Time to write feedback after an interview", 30, "days", 1, 180),
  L("feedback.edit_hours", "operations", "Time to edit feedback", 48, "hours", 0, 336),
  L("interview.decision_days", "operations", "Time for a company to decide after an interview", 5, "days", 1, 30),
  L("training.review_days", "operations", "Time for a company to review a finished training", 14, "days", 1, 60),
  L("account.deletion_undo_days", "operations", "Time to undo an account deletion", 14, "days", 0, 60),
  L("account.resignup_block_months", "operations", "Block a new account with the same phone or student number", 6, "months", 0, 36),
  L("student.track_change_per_year", "operations", "Track changes per year", 1, "changes", 0, 12),
  L("student.recent_graduate_years", "operations", "Counts as a recent graduate for", 2, "years", 1, 10),
  L("verification.sample_percent", "operations", "Automatic approvals shown to admins", 2, "%", 0, 100),
  L("student.interests_min", "operations", "Interests, fewest", 3, "interests", 1, 10),
  L("student.interests_max", "operations", "Interests, most", 8, "interests", 1, 30),
  L("student.skills_min", "operations", "Technical skills at sign-up, fewest", 3, "skills", 1, 20),
  L("student.no_pause_before_interview_days", "operations", "No pause or deletion before an interview", 7, "days", 0, 30),
  L("admin.login_attempts", "operations", "Admin sign-in attempts before a lock", 5, "attempts", 3, 20),
  L("admin.lock_minutes", "operations", "Admin lock after failed sign-ins", 15, "minutes", 1, 1440),
  L("admin.idle_minutes", "operations", "Admin session ends after no activity", 30, "minutes", 5, 480),
  L("company.trusted_device_days", "operations", "Company trusted device", 30, "days", 0, 90),
  L("company.weight_review_after_interviews", "operations", "Review a company's weight after rated interviews", 10, "interviews", 1, 100),
];

// ---------- store ----------
const KEY = "matchline-config-v1";
type Values = Record<string, number | Record<PlanId, number>>;
const defaults = (): Values => Object.fromEntries(DEFAULT_LIMITS.map((d) => [d.key, d.perPlan ?? d.value!]));
let values: Values = (() => {
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (raw && typeof raw === "object") return { ...defaults(), ...raw }; } catch { /* storage blocked */ }
  return defaults();
})();
const subs = new Set<() => void>();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };

/** The current value of a limit; plan limits use the plan (default "free"). */
export function getLimit(key: string, plan: PlanId = "free"): number {
  const v = values[key];
  if (v === undefined) throw new Error(`Unknown limit: ${key}`);
  return typeof v === "number" ? v : v[plan];
}

/** React hook: re-renders when the admin changes the value. */
export function useLimit(key: string, plan: PlanId = "free"): number {
  return useSyncExternalStore(subscribe, () => getLimit(key, plan), () => getLimit(key, plan));
}
export function useLimits() {
  return useSyncExternalStore(subscribe, () => values, () => values);
}

/** Admin change (Rules page). Clamped to the limit's sanity bounds. Returns the stored value. */
export function setLimit(key: string, value: number, plan: PlanId = "free"): number {
  const def = DEFAULT_LIMITS.find((d) => d.key === key);
  if (!def) throw new Error(`Unknown limit: ${key}`);
  const v = Math.min(def.max, Math.max(def.min, value));
  values = { ...values, [key]: def.perPlan ? { ...(values[key] as Record<PlanId, number>), [plan]: v } : v };
  save();
  sink?.(key, values[key]);
  return v;
}

let sink: ((key: string, value: number | Record<PlanId, number>) => void) | null = null;
/** The API layer sends admin changes to the server through this. */
export function setLimitSink(fn: typeof sink) { sink = fn; }
/** Values from the server (GET /settings); keys that aren't limits are ignored. */
export function applyServerLimits(server: Record<string, unknown>) {
  const next = { ...values };
  for (const d of DEFAULT_LIMITS) {
    const v = server[d.key];
    if (typeof v === "number") next[d.key] = d.perPlan ? { ...(next[d.key] as Record<PlanId, number>), free: v } : v;
    else if (d.perPlan && v && typeof v === "object") next[d.key] = { ...(next[d.key] as Record<PlanId, number>), ...(v as Record<PlanId, number>) };
  }
  values = next; save();
}
export function resetLimits() { values = defaults(); save(); }

/** Fill {key} placeholders in a message with live limit values: "You can't change it for {skill.raise_cooldown_days} days". */
export function withLimits(text: string, plan: PlanId = "free"): string {
  return text.replace(/\{([a-z_.]+)\}/g, (_, k) => String(getLimit(k, plan)));
}
