// Algorithm page numbers (plan V2 admin 7; BACKEND_HANDOFF.md section 6). The backend computes
// these; the shapes below are what the frontend expects. Mock values for the prototype.

export const MATCH_BANDS = [
  { band: "80%+", applied: 120, interviewed: 64, offered: 31, trainingSuccess: 88 },
  { band: "70-79%", applied: 210, interviewed: 41, offered: 18, trainingSuccess: 81 },
  { band: "60-69%", applied: 180, interviewed: 22, offered: 7, trainingSuccess: 70 },
  { band: "Below 60%", applied: 95, interviewed: 9, offered: 2, trainingSuccess: 64 },
];
export const GAP_SKILLS = [
  { skill: "React", interviews: 48, gapPct: 40 }, { skill: "SQL", interviews: 61, gapPct: 33 },
  { skill: "Excel", interviews: 37, gapPct: 27 }, { skill: "Figma", interviews: 22, gapPct: 18 }, { skill: "Copywriting", interviews: 15, gapPct: 13 },
];
/** Assessment score vs the companies' rating, for the 6 interview-visible soft skills (out of 100). */
export const ASSESS_VS_COMPANY = [
  { skill: "Spoken communication", assessment: 78, companies: 61 }, { skill: "Active listening", assessment: 72, companies: 69 },
  { skill: "Problem solving", assessment: 70, companies: 66 }, { skill: "Critical thinking", assessment: 68, companies: 63 },
  { skill: "Openness to feedback", assessment: 81, companies: 77 }, { skill: "Adaptability & resilience", assessment: 74, companies: 70 },
];
export const SELF_VS_VERIFIED = [
  { field: "IT", gap: 1.8 }, { field: "Marketing & social media", gap: 1.1 }, { field: "Media & PR", gap: 0.9 }, { field: "Design", gap: 0.6 }, { field: "Business & accounting", gap: 1.2 },
];
export const SKILL_RATING_STATS = { raises: 412, raisesLoweredAgain: 96, appeals: 38, appealsAccepted: 11, avgDropFullWeight: 1.9, avgDropWeighted: 1.4, locked: 7 };
export const VERSIONS = [
  { at: "2026-05-11", what: "Strikes before lock 4 → 3", effect: "Locked skills +3 in 6 days" },
  { at: "2026-04-28", what: "Default weights Technical 60 / Soft 40 → 70 / 30", effect: "Matching success 58% → 63%" },
  { at: "2026-04-02", what: "Assessment version 1.1 → 1.2 (Communication scenarios)", effect: "Spoken communication gap 24 → 17 points" },
  { at: "2026-03-15", what: "New company weight 1.0 → 0.75", effect: "Average drop from new companies −0.4 levels" },
];
export const ASSESSMENT_VERSION = "1.2";
