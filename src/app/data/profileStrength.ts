// Profile strength: how complete a student's profile is (not how good a match it is).
// The same rules will run on the backend each time the profile is saved, and the result is
// stored with its breakdown. Calibration after interviews never changes this number.
//
//   Basic info        10   name, city, short bio
//   Education         10   university, major, graduation year
//   Technical skills  25   5 or more skills, each with a level (partial credit per skill)
//   Proof             20   a project link or achievement line for the top 3 skills
//   Assessment        15   assessment finished (behavioural traits come from it)
//   Interests         10   3 or more interest areas
//   Work preferences  10   type of work, place and hours

import { MOCK_STUDENTS } from "./mockData";
import { CANDIDATES } from "./hiring";

export interface StrengthPart { key: string; label: string; weight: number; earned: number; next?: string; to: string }

export interface StrengthInput {
  name?: string; city?: string; bio?: string;
  university?: string; major?: string; graduationYear?: number;
  skills: { name: string; level?: number; project?: string; achievement?: string }[];
  assessmentDone: boolean; interests: string[];
  preferences?: { workModel?: string; location?: string; hours?: string };
}

export function profileStrength(p: StrengthInput) {
  const basic = [p.name, p.city, p.bio].filter(Boolean).length / 3;
  const edu = [p.university, p.major, p.graduationYear].filter(Boolean).length / 3;
  const rated = p.skills.filter((s) => s.level !== undefined).length;
  const tech = Math.min(rated / 5, 1);
  const top = [...p.skills].sort((a, b) => (b.level ?? 0) - (a.level ?? 0)).slice(0, 3);
  const proof = top.length ? top.filter((s) => s.project || s.achievement).length / 3 : 0;
  const prefs = [p.preferences?.workModel, p.preferences?.location, p.preferences?.hours].filter(Boolean).length / 3;
  const parts: StrengthPart[] = [
    { key: "basic", label: "Basic info", weight: 10, earned: basic, next: "Add your city and a short bio", to: "/student/update-profile?tab=basic" },
    { key: "education", label: "Education", weight: 10, earned: edu, next: "Complete your education", to: "/student/update-profile?tab=education" },
    { key: "skills", label: "Technical skills", weight: 25, earned: tech, next: `Add ${Math.max(0, 5 - rated)} more technical skill${5 - rated === 1 ? "" : "s"} with a level`, to: "/student/update-profile?tab=technical" },
    { key: "proof", label: "Proof", weight: 20, earned: proof, next: "Add a project link or achievement to your top skills", to: "/student/update-profile?tab=technical" },
    { key: "assessment", label: "Assessment", weight: 15, earned: p.assessmentDone ? 1 : 0, next: "Finish the assessment", to: "/student/assessment" },
    { key: "interests", label: "Interests", weight: 10, earned: Math.min(p.interests.length / 3, 1), next: "Pick at least 3 interests", to: "/student/update-profile?tab=interests" },
    { key: "preferences", label: "Work preferences", weight: 10, earned: prefs, next: "Set your work preferences", to: "/student/update-profile?tab=preferences" },
  ];
  const score = Math.round(parts.reduce((n, x) => n + x.weight * x.earned, 0));
  // Missing parts, biggest gain first
  const steps = parts.filter((x) => x.earned < 1).sort((a, b) => b.weight * (1 - b.earned) - a.weight * (1 - a.earned));
  return { score, parts, steps };
}

/** The demo student (s1), from the mock profile and the skills with proof. */
export function demoStudentStrength() {
  const s = MOCK_STUDENTS[0];
  const c = CANDIDATES.find((x) => x.id === s.id);
  return profileStrength({
    name: s.name, city: "Palo Alto", bio: "Frontend developer who likes clean, accessible interfaces.",
    university: s.university, major: s.major, graduationYear: s.graduationYear,
    skills: s.skills.technical.map((k) => ({ ...k, ...(c?.skills.find((x) => x.name === k.name) ?? {}) })),
    assessmentDone: true, interests: s.interests,
    preferences: { workModel: "Hybrid" },
  });
}
