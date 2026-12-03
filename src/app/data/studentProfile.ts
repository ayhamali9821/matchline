import { useSyncExternalStore } from "react";
import { SOFT_SKILL_GROUPS } from "./softSkills";
import { pushProfile } from "../api/sync";

// The signed-in student's profile (plan V2 student 4b). Mock data shaped like the backend:
// background, track, preferences, interests, the 15 soft skill results and the interview history.

export interface InterviewRecord {
  id: string; company: string; companyId: string; role: string; date: string; mode: "Online" | "On site";
  result: "Offer" | "Not selected" | "Waiting"; matchThen: number; reason?: string;
  changes: { skill: string; from: number; to: number; kind: "technical" | "soft" }[];
  feedback?: string; questions: { from: "you" | "company"; text: string }[]; rated?: boolean;
}

export interface Profile {
  name: string; email: string; phone: string; city: string; linkedin: string; portfolio: string;
  type: "University student" | "Recent graduate" | "Course learner" | "Career switcher"; verified: boolean; verifiedUntil?: string;
  university: string; major: string; gradYear: number;
  courses: { name: string; provider: string; date: string; link?: string }[];
  experience: { company: string; role: string; months: number }[];
  track: string; track2?: string; trackChangedAt?: string;
  modes: string[]; cities: string[]; from: string; to: string; hours: number; pay: string;
  interests: string[];
  soft: Record<string, number>;
  interviews: InterviewRecord[];
  /** From the backend (API mode): "Active" | "In Training" | "Not looking". */
  status?: string;
}

const SOFT: Record<string, number> = {
  "Spoken communication": 72, "Written communication": 81, "Active listening": 77,
  "Teamwork": 88, "Conflict resolution": 64, "Leadership": 58,
  "Problem solving": 85, "Critical thinking": 79, "Attention to detail": 74,
  "Planning & time management": 69, "Accountability": 83, "Initiative": 76,
  "Openness to feedback": 90, "Learning agility": 86, "Adaptability & resilience": 71,
};

const SEED: Profile = {
  name: "Alex Chen", email: "alex.chen@ju.edu.jo", phone: "+962 79 555 0142", city: "Amman", linkedin: "linkedin.com/in/alexchen", portfolio: "alexchen.dev",
  type: "University student", verified: true, verifiedUntil: "2026-06-15",
  university: "University of Jordan", major: "Computer Science", gradYear: 2027,
  courses: [{ name: "Meta Front-End Developer", provider: "Coursera", date: "2025", link: "coursera.org/verify/ABC123" }],
  experience: [{ company: "University IT Center", role: "Student assistant", months: 6 }],
  track: "cs", track2: "", trackChangedAt: "2026-03-02",
  modes: ["Hybrid", "On site"], cities: ["Amman"], from: "2026-06-01", to: "2026-09-01", hours: 30, pay: "Either",
  interests: ["frontend", "cloud", "web"],
  soft: SOFT,
  interviews: [
    { id: "iv1", company: "Stellar Cloud", companyId: "c1", role: "Frontend Intern", date: "2026-05-18", mode: "Online", result: "Waiting", matchThen: 88, changes: [],
      questions: [{ from: "you", text: "Will the technical part be live coding or a walkthrough?" }, { from: "company", text: "A walkthrough of one of your projects, about 20 minutes." }] },
    { id: "iv2", company: "DataPulse", companyId: "c2", role: "Frontend Intern", date: "2026-05-13", mode: "On site", result: "Not selected", matchThen: 81, reason: "Skill gap",
      changes: [{ skill: "React", from: 7, to: 6, kind: "technical" }, { skill: "JavaScript", from: 8, to: 8, kind: "technical" }, { skill: "Spoken communication", from: 76, to: 72, kind: "soft" }],
      feedback: "Strong JavaScript and clear thinking. React state management and hooks need more practice; you struggled to explain when effects run.", questions: [], rated: false },
    { id: "iv3", company: "BrightLabs", companyId: "c4", role: "Web Intern", date: "2026-01-20", mode: "Online", result: "Offer", matchThen: 84,
      changes: [{ skill: "JavaScript", from: 8, to: 8, kind: "technical" }, { skill: "SQL", from: 5, to: 5, kind: "technical" }],
      feedback: "Solid fundamentals and good questions about our codebase.", questions: [], rated: true },
  ],
};

const KEY = "matchline-student-profile-v2";
let state: Profile = (() => { try { const r = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (r?.soft) return r; } catch { /* storage blocked */ } return SEED; })();
const subs = new Set<() => void>();
export function setProfile(patch: Partial<Profile>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
/** A change made by the student: update locally, then save the backend-owned fields. */
export function editProfile(patch: Partial<Profile>) { setProfile(patch); pushProfile(patch); }
export const getProfile = () => state;
export function useProfile() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => state, () => state);
}
export const softRanked = (p: Profile) => SOFT_SKILL_GROUPS.flatMap((g) => g.skills).map((s) => ({ skill: s, value: p.soft[s] ?? 0 })).sort((a, b) => b.value - a.value);
