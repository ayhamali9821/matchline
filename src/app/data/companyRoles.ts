// Past roles a company can post again (plan V2 company 4). Shaped like the create form draft so
// "Post again" copies everything except dates, applicants and stats.

export interface RoleDraft {
  title: string; summary: string; description: string; tracks: string[];
  who: "university" | "students_graduates" | "anyone"; seats: number; mode: string; city: string;
  start: string; weeks: number; hours: number; paid: "paid" | "unpaid"; amount: string; jobChance: "yes" | "no" | "maybe"; deadline: string;
  skills: { id: string; min: number; required: boolean; share: number }[];
  soft: { skill: string; share: number }[]; interests: string[];
  technical: number; threshold: number;
  supervisor: string; phases: string; learn: string;
}
export interface PastRole { id: string; closedAt: string; draft: RoleDraft; last: { applied: number; interviewed: number; hired: number; avgMatchOfHires: number } }

export const PAST_ROLES: PastRole[] = [
  { id: "past-design", closedAt: "2026-03-30", last: { applied: 48, interviewed: 6, hired: 2, avgMatchOfHires: 76 },
    draft: { title: "Product Design Training", summary: "Design real screens with our product team and ship one feature end to end.", description: "A design internship: user research, wireframes and a shipped feature, with weekly critiques from a senior designer.",
      tracks: ["ux", "graphic"], who: "anyone", seats: 1, mode: "On site", city: "Amman", start: "", weeks: 8, hours: 30, paid: "paid", amount: "250 JOD / month", jobChance: "maybe", deadline: "",
      skills: [{ id: "figma", min: 6, required: true, share: 50 }, { id: "research", min: 4, required: true, share: 30 }, { id: "proto", min: 4, required: false, share: 20 }, { id: "sketch-old", min: 3, required: false, share: 0 }],
      soft: [{ skill: "Openness to feedback", share: 40 }, { skill: "Spoken communication", share: 30 }, { skill: "Problem solving", share: 30 }], interests: ["uxr"],
      technical: 60, threshold: 65, supervisor: "Lina Haddad, Senior Designer", phases: "Weeks 1-2 research, 3-6 design, 7-8 ship", learn: "Research, interaction design, working with engineers" } },
  { id: "past-frontend", closedAt: "2026-02-15", last: { applied: 61, interviewed: 9, hired: 3, avgMatchOfHires: 82 },
    draft: { title: "Frontend Engineering Intern", summary: "Build React features with the web team and ship to real users.", description: "Work with the frontend team on React components, API integration and testing. Weekly mentoring with a senior engineer.",
      tracks: ["cs", "se"], who: "students_graduates", seats: 3, mode: "Hybrid", city: "Amman", start: "", weeks: 12, hours: 35, paid: "paid", amount: "300 JOD / month", jobChance: "yes", deadline: "",
      skills: [{ id: "react", min: 6, required: true, share: 40 }, { id: "ts", min: 5, required: true, share: 35 }, { id: "js", min: 6, required: false, share: 25 }],
      soft: [{ skill: "Teamwork", share: 35 }, { skill: "Problem solving", share: 35 }, { skill: "Openness to feedback", share: 30 }], interests: ["frontend", "web"],
      technical: 70, threshold: 70, supervisor: "Omar Saleh, Senior Engineer", phases: "Onboarding, two features, demo day", learn: "Code review, testing, shipping to production" } },
];
