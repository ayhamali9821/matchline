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

// Soft skills a company can see in an interview, so it may rate them in the decision dialog.
// The other 9 show only during training and keep their assessment score (plan V2, company 5).
export const INTERVIEW_VISIBLE = ["Spoken communication", "Active listening", "Problem solving", "Critical thinking", "Openness to feedback", "Adaptability & resilience"];
export const isInterviewVisible = (skill: string) => INTERVIEW_VISIBLE.includes(skill);
