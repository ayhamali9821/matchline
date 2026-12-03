import type { Candidate } from "./hiring";
import { INTERVIEW_VISIBLE } from "./softSkills";

// Trust details companies see in search (plan V2 company 2). Shaped like the backend's student
// index: user type, verification badge, track, which skill levels companies verified, the 6
// interview-visible soft skills, and contact details only after an interview is booked.

export type UserType = "University student" | "Recent graduate" | "Course learner" | "Career switcher";
export interface TrustExtras {
  type: UserType; verifiedStudent: boolean; track: string; city: string; mode: string;
  verifiedSkills: Record<string, number>; // skill name -> companies that verified it
  soft: Record<string, number>;           // % for interview-visible soft skills
  hiddenFromUs: boolean;                  // the student hid their profile from this company or its sector
  email: string; phone: string;
}
const TRACK: Record<string, string> = { "Computer Science": "Computer Science", "Software Engineering": "Software Engineering", EECS: "Computer Engineering", "Data Science": "Data Science & AI", HCI: "UX/UI Design", "Computer Engineering": "Computer Engineering" };
const TYPES: UserType[] = ["University student", "University student", "Recent graduate", "Course learner", "University student", "Career switcher"];
const hash = (s: string) => [...s].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);

export function trustExtras(c: Candidate): TrustExtras {
  // API mode: only what the backend gives a company. No contact details in search.
  if (c.real) return { type: c.real.type as UserType, verifiedStudent: c.real.verified, track: c.major, city: "", mode: "", verifiedSkills: c.real.verifiedSkills, soft: c.real.soft, hiddenFromUs: false, email: "", phone: "" };
  const h = hash(c.id);
  const type = TYPES[h % TYPES.length];
  const verifiedSkills = Object.fromEntries(c.skills.filter((_, i) => (h + i) % 3 === 0).map((s, i) => [s.name, 1 + ((h + i) % 3)]));
  const soft = Object.fromEntries(INTERVIEW_VISIBLE.map((k, i) => [k, 55 + ((h * (i + 3)) % 40)]));
  return {
    type, verifiedStudent: type === "University student" && h % 2 === 0, track: TRACK[c.major] ?? c.major,
    city: ["Amman", "Irbid", "Zarqa"][h % 3], mode: ["Hybrid", "On site", "Online"][h % 3],
    verifiedSkills, soft, hiddenFromUs: c.id === "s13",
    email: `${c.name.toLowerCase().split(" ")[0]}@example.com`, phone: `+962 7${h % 10} ${String(100 + (h % 900)).padStart(3, "0")} ${String(1000 + (h % 9000)).slice(0, 4)}`,
  };
}
