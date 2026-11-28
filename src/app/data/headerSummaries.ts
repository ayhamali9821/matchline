// Header summary numbers per page (plan: "Header summary per page").
// Counts that the mock data can answer are computed; the rest are fixed mock values
// shaped like the backend response, so only the data source changes later.
import { MOCK_OPPORTUNITIES, MOCK_STUDENTS, MOCK_APPLICATIONS } from "./mockData";
import { COMPANY_PROFILES } from "./companyData";

export interface SummaryItem {
  value: string;
  label: string;
}

const s = (value: string | number, label: string): SummaryItem => ({ value: String(value), label });

const published = MOCK_OPPORTUNITIES.filter((o) => o.status === "Published");
const studentApps = MOCK_APPLICATIONS.filter((a) => a.studentId === "s1");

const SUMMARIES: Record<string, SummaryItem[]> = {
  "/student/dashboard": [s(2, "replies needed"), s(published.length, "matches"), s(1, "interview this week")],
  "/student/opportunities": [s(published.length, "matches"), s(3, "new this week"), s(2, "closing soon")],
  "/student/companies": [s(COMPANY_PROFILES.length, "companies"), s(COMPANY_PROFILES.filter((c) => c.verified).length, "hiring now")],
  "/student/my-activity": [s(studentApps.length, "applications"), s(2, "under review"), s(1, "interview")],
  "/student/feedback": [s(3, "new feedback"), s(1, "company to rate")],
  "/student/profile": [s("92%", "profile"), s(2, "steps left")],
  "/company/dashboard": [s(7, "waiting for a decision"), s(2, "interviews today")],
  "/company/opportunities": [s(4, "published"), s(1, "draft"), s(1, "closes this week")],
  "/company/candidates": [s(38, "matches"), s(3, "new this week")],
  "/company/pipeline": [s(12, "applied"), s(4, "in interview"), s(1, "matched")],
  "/company/interviews": [s(2, "today"), s(1, "awaiting student reply")],
  "/company/feedback": [s(2, "to write"), s(1, "under admin review")],
  "/company/insights": [s(128, "applicants"), s("84%", "average match")],
  "/admin/dashboard": [s(5, "companies waiting"), s(4, "flagged reviews"), s(1, "status request")],
  "/admin/verification": [s(5, "waiting"), s(1, "high risk"), s("3 days", "oldest request")],
  "/admin/users": [s(MOCK_STUDENTS.length, "students"), s(COMPANY_PROFILES.length, "companies")],
  "/admin/questions": [s(24, "questions"), s(3, "inactive")],
  "/admin/skills": [s(120, "skills"), s(8, "categories")],
  "/admin/override": [s(1, "pending request")],
  "/admin/feedback-moderation": [s(4, "flagged"), s(18, "pending")],
  "/admin/logs": [s(42, "actions today")],
};

export function getHeaderSummary(pathname: string): SummaryItem[] {
  return SUMMARIES[pathname.replace(/\/$/, "")] ?? [];
}
