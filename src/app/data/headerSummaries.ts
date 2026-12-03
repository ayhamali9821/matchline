// Header summary numbers per page (plan: "Header summary per page").
// Counts that the mock data can answer are computed; the rest are fixed mock values
// shaped like the backend response, so only the data source changes later.
import { MOCK_OPPORTUNITIES, MOCK_STUDENTS } from "./mockData";
import { demoStudentStrength } from "./profileStrength";
import { COMPANY_PROFILES } from "./companyData";
import { getTaxonomy } from "./taxonomy";
import { getProfile } from "./studentProfile";
import { getAdmin, openCounts, isLate, riskOf, platform, ASSESSMENT } from "./admin";
import { COMPANY_ROLES, getHiring, needsDecision } from "./hiring";
import { OPPORTUNITIES } from "./opportunityDetails";
import { activityApps } from "../api/studentData";

const API = import.meta.env.VITE_USE_API === "true";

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
  "/student/profile": [s(`${demoStudentStrength().score}%`, "profile"), s(demoStudentStrength().steps.length, "steps left")],
  "/company/dashboard": [s(6, "waiting for a decision"), s(2, "interviews coming up")],
  "/company/opportunities": [s(4, "published"), s(1, "draft"), s(1, "closes this week")],
  "/company/candidates": [s(12, "candidates"), s(6, "new this week")],
  "/company/pipeline": [s(4, "applied"), s(4, "in interview"), s(1, "matched")],
  "/company/interviews": [s(2, "upcoming"), s(2, "need a decision")],
  "/company/feedback": [s(2, "to write"), s(3, "from students")],
  "/company/insights": [s(128, "applicants"), s("84%", "average match")],
};

// Admin numbers are live: they come from the admin store, like the pages themselves.
function adminSummary(path: string): SummaryItem[] | undefined {
  const a = getAdmin(), n = openCounts(a);
  const late = (xs: { at: string }[]) => xs.filter((x) => isLate(x.at)).length;
  const pending = a.companies.filter((c) => c.status === "Pending");
  const map: Record<string, SummaryItem[]> = {
    "/admin/dashboard": [s(n.companies + n.students + n.feedback + n.requests + n.credibility + n.accounts + n.reports + n.late, "open cases")],
    "/admin/verification": [s(pending.length, "pending"), s(pending.filter((c) => riskOf(c).level === "High").length, "high risk"), s(late(pending.map((c) => ({ at: c.submittedAt }))), "over 48 hours")],
    "/admin/users": platform ? [s(platform.students, "students"), s(platform.verifiedCompanies, "companies"), s(n.accounts, "account requests")] : [s(a.students.length, "students"), s(a.companyUsers.length, "companies"), s(n.accounts, "account requests")],
    "/admin/requests": [s(n.requests, "open requests")],
    "/admin/reports": [s(n.reports, "open reports"), s(late(a.reports.filter((r) => r.status === "Open")), "over 48 hours")],
    "/admin/credibility": [s(n.credibility, "open flags")],
    "/admin/feedback-moderation": [s(a.feedback.filter((f) => f.status === "Flagged").length, "flagged"), s(a.feedback.filter((f) => f.status === "Pending").length, "pending")],
    "/admin/skills": [s(getTaxonomy().skills.length, "skills"), s(getTaxonomy().tracks.length, "tracks"), s(a.suggestions.filter((g) => g.status === "Open").length, "suggestions")],
    "/admin/algorithm": platform ? [s(platform.assessment?.started ? `${Math.round((platform.assessment!.finished / platform.assessment?.started) * 100)}%` : "—", "finished the assessment")] : [s(`${Math.round((ASSESSMENT.finished / ASSESSMENT.started) * 100)}%`, "finished"), s(`${ASSESSMENT.avgMinutes} min`, "average")],
    "/admin/rules": [s(a.rules.filter((r) => r.on).length, "rules on")],
    "/admin/logs": [s(a.logs.length, "lines")],
  };
  // The admin pages moved under sections; the header follows them.
  const MOVED: Record<string, string> = { "/admin/queue/verification": "/admin/verification", "/admin/queue/reports": "/admin/reports", "/admin/queue/requests": "/admin/requests",
    "/admin/queue/feedback": "/admin/feedback-moderation", "/admin/people/users": "/admin/users", "/admin/people/trust": "/admin/credibility", "/admin/matching/skills": "/admin/skills",
    "/admin/matching/algorithm": "/admin/algorithm", "/admin/settings/rules": "/admin/rules" };
  return map[MOVED[path] ?? path];
}

function studentFeedbackSummary(): SummaryItem[] {
  const done = getProfile().interviews.filter((i) => i.result !== "Waiting");
  return [s(done.filter((i) => !i.rated).length, "to write"), s(done.filter((i) => i.feedback).length + 1, "received")];
}

// API mode: company numbers come from the hiring store the backend fills.
function companySummary(path: string): SummaryItem[] | undefined {
  const mine = getHiring().entries.filter((e) => COMPANY_ROLES.includes(e.opportunityId));
  const roles = OPPORTUNITIES.filter((o) => COMPANY_ROLES.includes(o.id));
  const upcoming = mine.filter((e) => e.interview && !e.interview.done && e.interview.status !== "cancelled").length;
  const decide = mine.filter(needsDecision).length;
  const active = mine.filter((e) => e.stage !== "Rejected");
  const map: Record<string, SummaryItem[]> = {
    "/company/dashboard": [s(decide, "waiting for a decision"), s(upcoming, "interviews coming up")],
    "/company/opportunities": [s(roles.filter((o) => o.status === "Published").length, "published"), s(roles.filter((o) => o.status === "Draft").length, "draft")],
    "/company/candidates": [s(active.length, "applicants")],
    "/company/pipeline": [s(active.filter((e) => e.stage === "Applied").length, "applied"), s(active.filter((e) => e.stage === "Interview").length, "in interview"), s(active.filter((e) => e.stage === "Matched").length, "matched")],
    "/company/interviews": [s(upcoming, "upcoming"), s(decide, "need a decision")],
  };
  return map[path];
}

// API mode: student numbers come from the opportunities and applications the backend fills.
function studentSummary(path: string): SummaryItem[] | undefined {
  const today = new Date(), day = 864e5;
  const live = activityApps.filter((a) => a.status !== "Rejected" && a.status !== "Withdrawn" && a.status !== "In Training");
  const week = live.filter((a) => a.interviewDate && new Date(a.interviewDate).getTime() - today.getTime() < 7 * day && new Date(a.interviewDate) >= today).length;
  const offers = live.filter((a) => a.status === "Matched").length;
  const matched = OPPORTUNITIES.filter((o) => o.matchScore > 0);
  const fresh = matched.filter((o) => o.postedAt && today.getTime() - new Date(o.postedAt).getTime() < 7 * day).length;
  const closing = matched.filter((o) => o.deadline && new Date(o.deadline).getTime() - today.getTime() < 7 * day && new Date(o.deadline) >= today).length;
  const map: Record<string, SummaryItem[]> = {
    "/student/dashboard": [s(offers, "offers to answer"), s(matched.length, "matches"), s(week, "interviews this week")],
    "/student/opportunities": [s(matched.length, "matches"), s(fresh, "new this week"), s(closing, "closing soon")],
    "/student/my-activity": [s(live.length, "active applications"), s(live.filter((a) => a.status === "Interview").length, "interviews"), s(offers, "offers to answer")],
  };
  return map[path];
}

export function getHeaderSummary(pathname: string): SummaryItem[] {
  const path = pathname.replace(/\/$/, "");
  if (API && path.startsWith("/company/")) return companySummary(path) ?? [];
  if (API && path.startsWith("/student/")) return studentSummary(path) ?? [];
  if (API && !path.startsWith("/admin/")) return [];
  if (path === "/student/feedback") return studentFeedbackSummary();
  return (path.startsWith("/admin/") ? adminSummary(path) : undefined) ?? SUMMARIES[path] ?? [];
}
