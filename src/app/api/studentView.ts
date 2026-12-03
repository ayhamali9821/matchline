import { apiEnabled } from "./client";
import { activityApps } from "./studentData";
import { MOCK_STUDENTS } from "../data/mockData";
import { getProfile } from "../data/studentProfile";
import { getSkillTrust } from "../data/skillTrust";
import { getTaxonomy } from "../data/taxonomy";
import { demoStudentStrength, profileStrength } from "../data/profileStrength";

// The signed-in student as the pages show them. Demo mode: the mock student (s1).
// API mode: built from the real profile, skills and applications, so no page shows someone else.

type Mock = (typeof MOCK_STUDENTS)[number];
const skillName = (id: string) => getTaxonomy().skills.find((s) => s.id === id)?.name ?? id;
const interestName = (id: string) => getTaxonomy().interests.find((s) => s.id === id)?.name ?? id;

/** Same shape as the mock student, so the existing pages and PublicProfile work unchanged. */
export function currentStudent(): Mock {
  const m = MOCK_STUDENTS[0];
  if (!apiEnabled) return m;
  const p = getProfile(), skills = getSkillTrust();
  const soft = Object.entries(p.soft).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return {
    ...m, id: "me", name: p.name, email: p.email, university: p.university, major: p.major, graduationYear: p.gradYear,
    status: p.status ?? "Active", profileStrength: studentStrength().score,
    skills: {
      technical: [...skills].sort((a, b) => (b.verified ?? b.self) - (a.verified ?? a.self)).map((s) => ({ name: skillName(s.skillId), level: Math.max(1, Math.ceil((s.verified ?? s.self) / 2)) })),
      soft: soft.map(([name, v]) => ({ name, level: Math.max(1, Math.ceil(v / 20)) })),
    },
    interests: p.interests.map(interestName),
  };
}

/** Profile strength from the real profile in API mode. */
export function studentStrength() {
  if (!apiEnabled) return demoStudentStrength();
  const p = getProfile();
  return profileStrength({
    name: p.name, city: p.city, bio: p.portfolio || p.linkedin,
    university: p.university, major: p.major, graduationYear: p.gradYear,
    skills: getSkillTrust().map((s) => ({ name: skillName(s.skillId), level: s.self, project: s.evidence[0] })),
    assessmentDone: Object.keys(p.soft).length > 0, interests: p.interests,
    preferences: { workModel: p.modes[0], location: p.cities[0], hours: p.hours ? String(p.hours) : undefined },
  });
}

/** Where the student is on the path Profile → Applied → Interview → Offer → Training (API mode). */
export function studentPath() {
  const live = activityApps.filter((a) => a.status !== "Rejected" && a.status !== "Withdrawn");
  const has = (s: string) => live.filter((a) => a.status === s);
  const training = has("In Training"), offers = has("Matched"), interviews = has("Interview");
  const current = training.length ? 4 : offers.length ? 3 : interviews.length ? 2 : live.length ? 1 : 0;
  const nextIv = interviews.filter((a) => a.interviewDate).sort((a, b) => a.interviewDate!.localeCompare(b.interviewDate!))[0];
  const subs = ["Done", live.length ? `${live.length} role${live.length > 1 ? "s" : ""}` : "", nextIv ? `${nextIv.companyName}, ${new Date(nextIv.interviewDate!).toLocaleDateString("en-GB", { weekday: "short" })}` : "", offers[0]?.companyName ?? "", training[0]?.companyName ?? ""];
  const events = interviews.filter((a) => a.interviewDate).map((a) => ({ day: a.interviewDate!.slice(0, 10), kind: "Interview", what: `${a.companyName} ${a.interviewDate!.slice(11, 16)}`, to: "/student/my-activity?tab=applications" }));
  return { current, subs, events, nextIv };
}
