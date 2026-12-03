// Extra opportunity fields the backend will return (city, work model, field, deadline,
// seats, duration, description). Kept beside MOCK_OPPORTUNITIES so the page reads one
// shape; only the data source changes when the backend exists.
import { MOCK_OPPORTUNITIES, type MockOpportunity } from "./mockData";
import { COMPANY_PROFILES } from "./companyData";

export type WorkModel = "Remote" | "Hybrid" | "On site";

export interface OpportunityDetails {
  city: string;
  workModel: WorkModel;
  field: "Engineering" | "Design" | "Data" | "Education";
  deadline: string; // ISO date
  seats: number;
  durationWeeks: number;
  description: string;
}

/** "Today" for date maths. Demo mode pins it to the mock data (May 2026); API mode uses the real date. */
const localToday = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 10); };
export const MOCK_TODAY = import.meta.env.VITE_USE_API === "true" ? localToday() : "2026-05-17";

const DETAILS: Record<string, OpportunityDetails> = {
  o1: { city: "Remote", workModel: "Remote", field: "Engineering", deadline: "2026-06-01", seats: 3, durationWeeks: 12, description: "Build product features with the web team: React components, API integration and testing. Weekly mentoring with a senior engineer." },
  o2: { city: "New York", workModel: "Hybrid", field: "Data", deadline: "2026-05-30", seats: 2, durationWeeks: 16, description: "Work with the analytics team on data pipelines and model evaluation for customer dashboards." },
  o3: { city: "San Francisco", workModel: "Hybrid", field: "Engineering", deadline: "2026-06-09", seats: 2, durationWeeks: 12, description: "Help the platform team build and monitor backend services and internal APIs." },
  o4: { city: "San Francisco", workModel: "On site", field: "Design", deadline: "2026-05-20", seats: 1, durationWeeks: 8, description: "A design training track: user research, wireframes and a shipped feature by the end." },
  o5: { city: "Remote", workModel: "Remote", field: "Data", deadline: "2026-06-05", seats: 2, durationWeeks: 12, description: "Model data in the warehouse and write the transformations behind product metrics." },
  o6: { city: "Austin", workModel: "Remote", field: "Engineering", deadline: "2026-05-22", seats: 2, durationWeeks: 10, description: "Ship features in the consumer mobile app with the React Native team." },
  o7: { city: "Boston", workModel: "Hybrid", field: "Education", deadline: "2026-05-19", seats: 1, durationWeeks: 12, description: "Work with teachers and designers to improve how students use the learning platform." },
  o8: { city: "Remote", workModel: "Remote", field: "Data", deadline: "2026-06-12", seats: 1, durationWeeks: 20, description: "Part-time analysis of course data to help the curriculum team plan new content." },
};

const FALLBACK: OpportunityDetails = { city: "Remote", workModel: "Remote", field: "Engineering", deadline: "2026-06-30", seats: 1, durationWeeks: 12, description: "" };

export type Opportunity = MockOpportunity & OpportunityDetails & {
  paid: boolean;
  startDate: string; // ISO date
  hours: "Full-time" | "Part-time";
  companyVerified: boolean;
  /** Interest areas (the same list students pick at registration). */
  interests: string[];
};

const INTERESTS: Record<string, string[]> = {
  o1: ["Frontend Development"], o2: ["Data & Analytics", "AI / Machine Learning"],
  o3: ["Backend Development"], o4: ["UI/UX"], o5: ["Data & Analytics"],
  o6: ["Mobile Development", "Frontend Development"], o7: ["UI/UX", "EdTech"], o8: ["Data & Analytics"],
};

const EXTRA: Record<string, { paid: boolean; startDate: string }> = {
  o1: { paid: true, startDate: "2026-06-15" }, o2: { paid: true, startDate: "2026-07-01" },
  o3: { paid: true, startDate: "2026-06-22" }, o4: { paid: false, startDate: "2026-06-01" },
  o5: { paid: true, startDate: "2026-07-06" }, o6: { paid: false, startDate: "2026-06-08" },
  o7: { paid: true, startDate: "2026-06-29" }, o8: { paid: false, startDate: "2026-06-15" },
};

export const OPPORTUNITIES: Opportunity[] = MOCK_OPPORTUNITIES.map((o) => ({
  ...o,
  ...(DETAILS[o.id] ?? FALLBACK),
  ...(EXTRA[o.id] ?? { paid: false, startDate: "2026-07-01" }),
  hours: o.type === "Part-time" ? "Part-time" : "Full-time",
  interests: INTERESTS[o.id] ?? [],
  companyVerified: COMPANY_PROFILES.find((c) => c.id === o.companyId)?.verified ?? false,
}));

const DAY = 86_400_000;
export function daysBetween(fromIso: string, toIso: string) {
  return Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / DAY);
}

/** "Today", "3 days ago", "2 weeks ago" relative to MOCK_TODAY. */
export function postedLabel(iso: string) {
  const d = daysBetween(iso, MOCK_TODAY);
  if (d <= 0) return "Today";
  if (d === 1) return "Yesterday";
  if (d < 14) return `${d} days ago`;
  return `${Math.floor(d / 7)} weeks ago`;
}

export function daysLeft(o: Opportunity) {
  return daysBetween(MOCK_TODAY, o.deadline);
}

/** One-line reason built from matched and missing skills (plan: Match score). */
export function reasonLine(matched: string[], missing: string[]) {
  const list = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  const a = matched.length ? `${list(matched)} ${matched.length === 1 ? "matches" : "match"}.` : "";
  const b = missing.length ? ` ${list(missing)} ${missing.length === 1 ? "is" : "are"} missing.` : "";
  return (a + b).trim();
}
