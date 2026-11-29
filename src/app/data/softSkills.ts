// The 15 soft skills, built into the backend assessment (plan/ADMIN_AND_NEXT_PLAN.md).
// The admin never adds or edits these; companies adjust them only after an interview.
export const SOFT_SKILL_GROUPS: { group: string; skills: string[] }[] = [
  { group: "Communication", skills: ["Spoken communication", "Written communication", "Active listening"] },
  { group: "People", skills: ["Teamwork", "Conflict resolution", "Leadership"] },
  { group: "Thinking", skills: ["Problem solving", "Critical thinking", "Attention to detail"] },
  { group: "Self-management", skills: ["Planning & time management", "Accountability", "Initiative"] },
  { group: "Growth", skills: ["Openness to feedback", "Learning agility", "Adaptability & resilience"] },
];
export const SOFT_SKILLS = SOFT_SKILL_GROUPS.flatMap((g) => g.skills);
