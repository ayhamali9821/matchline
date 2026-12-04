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

// One-line meaning of each skill, from the assessment's skill definitions (backend bank/SKILL_DEFINITIONS.md).
export const SOFT_SKILL_INFO: Record<string, string> = {
  "Spoken communication": "Says what matters, in an order and words the listener can act on, then checks it landed.",
  "Written communication": "Writes messages, emails and documents that the reader understands and can act on without a follow-up.",
  "Active listening": "Understands what the other person means and needs before responding.",
  "Teamwork": "Helps a group deliver together: clear roles, handoffs, shared information and mutual support.",
  "Conflict resolution": "Handles disagreement so that the issue is settled fairly and the relationship survives.",
  "Leadership": "Sets direction and enables others: clear goals, delegated ownership, and decisions when needed.",
  "Problem solving": "Finds the real cause and a solution that works, checking it rather than guessing.",
  "Critical thinking": "Judges claims and information by their evidence before accepting or acting on them.",
  "Attention to detail": "Produces accurate, complete work by checking what matters, without getting lost in what doesn't.",
  "Planning & time management": "Turns goals into a realistic plan, protects time for what matters, and adjusts early when things slip.",
  "Accountability": "Owns commitments and mistakes, and follows through until they are closed.",
  "Initiative": "Sees what needs doing and starts within their role, without waiting to be told, and checks the effect.",
  "Openness to feedback": "Seeks, hears and uses feedback to improve, including when it's uncomfortable.",
  "Learning agility": "Learns new things quickly and applies them in new situations, by diagnosing what to learn and practising it.",
  "Adaptability & resilience": "Adjusts to change and setbacks while keeping the goal, and recovers well under pressure.",
};
