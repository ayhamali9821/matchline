// Header summary numbers per page (plan: "Header summary per page").
// Counts that the mock data can answer are computed; the rest are fixed mock values
// shaped like the backend response, so only the data source changes later.
import { MOCK_OPPORTUNITIES, MOCK_STUDENTS } from "./mockData";
import { demoStudentStrength } from "./profileStrength";
import { COMPANY_PROFILES } from "./companyData";

export interface SummaryItem {
  value: string;
  label: string;
}

const s = (value: string | number, label: string): SummaryItem => ({ value: String(value), label });

const published = MOCK_OPPORTUNITIES.filter((o) => o.status === "Published");

const SUMMARIES: Record<string, SummaryItem[]> = {
  "/student/dashboard": [s(2, "replies needed"), s(published.length, "matches"), s(2, "interviews this week")],
  "/student/opportunities": [s(published.length, "matches"), s(3, "new this week"), s(2, "closing soon")],
  "/student/companies": [s(COMPANY_PROFILES.length, "companies"), s(COMPANY_PROFILES.filter((c) => c.openOpportunityCount > 0).length, "hiring now")],
  "/student/my-activity": [s(5, "active applications"), s(2, "interviews"), s(2, "invites to answer")],
  "/student/feedback": [s(3, "from companies"), s(1, "waiting for review")],
  "/student/profile": [s(`${demoStudentStrength().score}%`, "profile"), s(demoStudentStrength().steps.length, "steps left")],
  "/company/dashboard": [s(6, "waiting for a decision"), s(2, "interviews coming up")],
  "/company/opportunities": [s(4, "published"), s(1, "draft"), s(1, "closes this week")],
  "/company/candidates": [s(12, "candidates"), s(6, "new this week")],
  "/company/pipeline": [s(4, "applied"), s(4, "in interview"), s(1, "matched")],
  "/company/interviews": [s(2, "upcoming"), s(2, "need a decision")],
  "/company/feedback": [s(2, "in training"), s(1, "under admin review")],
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
