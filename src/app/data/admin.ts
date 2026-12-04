import { useSyncExternalStore } from "react";
import { MOCK_TODAY, daysBetween } from "./opportunityDetails";
import { addAdminMessage } from "./adminMessages";
import { getLimit } from "./config";
import { setTaxonomy } from "./taxonomy";
import { updateRequest, type StatusRequest as StudentStatusRequest } from "./statusRequests";

// Admin portal data (plan/ADMIN_AND_NEXT_PLAN.md). One store for every admin queue so the
// dashboard counts, the pages and the audit log always agree. Every decision goes through
// `act()`: it writes an Audit Log line and sends a notification back to the people involved.

export const NOW = `${MOCK_TODAY}T12:00`;
export const daysAgo = (iso: string) => Math.max(0, daysBetween(iso.slice(0, 10), MOCK_TODAY));
export const isLate = (iso: string) => daysAgo(iso) >= 2; // "Over 48 hours"

// Demo accounts whose notification bell is visible in the other portals.
const USER_ID: Record<string, string> = { s1: "user-1", c1: "user-3" };
export const userIdFor = (id: string) => USER_ID[id] ?? `user-${id}`;

export type AdminRole = "Admin";

export interface CompanyApp {
  id: string; name: string; industry: string; city: string; size: string; email: string; website: string;
  submittedAt: string; status: "Pending" | "Needs info" | "Approved" | "Rejected";
  docs: { licence: boolean; tax: boolean; profile: boolean };
  missing?: string[]; answeredAt?: string; reason?: string;
  /** API mode: what the backend knows instead of uploaded documents. */
  phone?: string; contactName?: string; registryNumber?: string; about?: string; answer?: string;
  checks?: { label: string; ok: boolean }[];
  calls?: { id: string; outcome: string; notes: string; callBackAt: string | null; createdAt: string }[];
}
export interface StudentUser {
  id: string; name: string; email: string; university: string; gradYear: number;
  status: "Active" | "In training" | "Suspended"; strength: number; applications: number;
  userType?: "University student" | "Recent graduate" | "Course learner" | "Career switcher";
  verification?: "Verified student" | "Verified graduate" | "Not verified";
  track?: string; assessmentDone?: boolean; lockedSkills?: number;
  lastSignIn: string; joinedAt: string; suspendedUntil?: string; history: { at: string; text: string }[];
}
export interface CompanyUser {
  id: string; name: string; email: string; city: string; industry: string; status: "Active" | "Suspended";
  sectorId?: string; size?: string;
  openRoles: number; rating: number; verifiedAt: string; lastSignIn: string; joinedAt: string; suspendedUntil?: string; history: { at: string; text: string }[];
  /** Admin decision: how much this company's ratings move students' levels (0.25-1.5). */
  weight?: number;
  /** Admin decision: interview difficulty 1 (easy) to 5 (very hard). */
  difficulty?: number;
}

// Student documents the automatic check could not settle, plus the random sample (plan V2 admin 5).
export interface StudentDoc {
  id: string; studentId: string; name: string; university: string; document: string; at: string;
  reason: string; source: "Failed check" | "Random sample"; checks: { label: string; ok: boolean | null }[];
  status: "Pending" | "Approved" | "Rejected"; decision?: string; documentUrl?: string | null; studentNumber?: string | null;
}
// Late company deadlines that reach the admin queue (plan V2 admin 11).
export interface LateItem { id: string; kind: "Interview decision" | "Training review"; companyId: string; company: string; student: string; due: string; status: "Open" | "Closed" }

// Full company page (plan V2 admin 3): every interview rating and every training outcome.
export type Verdict = "As described" | "Stronger" | "Weaker";
export interface InterviewRating {
  id: string; companyId: string; student: string; studentId: string; role: string; at: string;
  decision: "Offer" | "Not selected"; reason?: string;
  skills: { skill: string; verdict: Verdict; gap?: number }[];
}
export interface TrainingRecord {
  id: string; companyId: string; student: string; studentId: string; role: string; ended: string;
  completion: "Completed" | "Left early" | "Stopped by company"; performance: number; wouldHire: "Yes" | "Maybe" | "No";
  reviewedOnTime: boolean;
}
export interface AdminUser { id: string; name: string; email: string; role: AdminRole; lastSignIn: string }
/** Signals the system acts on by itself (strikes and locks); shown on the person's page, never queued for the admin. */
export const INFO_ONLY: string[] = ["Big gap", "Near lock", "Locked"];
export interface AccountRequest { id: string; userId: string; kind: "Student" | "Company"; name: string; reason: string; at: string; status: "Pending" | "Approved" | "Cancelled"; decision?: string; /** API mode: delete or name fix */ title?: string }
/** "My university isn't listed" from sign-up: added in one click; the student is emailed. */
export interface UniRequest { id: string; name: string; domain: string; email: string; at: string; status: "Pending" | "Added" | "Declined"; decision?: string }
export interface Note { id: string; userId: string; by: string; at: string; text: string }

export interface StatusRequest {
  id: string; studentId: string; student: string; current: string; requested: string; company: string; companyId: string;
  role: string; reason: string; at: string; companyReply: "Confirmed" | "Denied" | "Waiting";
  status: "Pending" | "Approved" | "Rejected"; decision?: string;
}
export interface UnlockRequest {
  id: string; studentId: string; student: string; skill: string; lockedAt: number; self: number; at: string;
  history: { at: string; text: string; down?: boolean }[]; newEvidence?: string[];
  status: "Pending" | "Unlocked" | "Kept locked"; decision?: string;
}

export type ReportKind = "Feedback disputes" | "Company reports" | "Student reports" | "Evidence";
export interface Report {
  id: string; kind: ReportKind; sub: string; from: string; fromId: string; against: string; againstId: string;
  at: string; text: string; quote?: string; status: "Open" | "Closed"; decision?: string; reason?: string;
  evidence?: { skill: string; level: number; links: string[]; interview: string; companyReason: string };
  appeal?: boolean;
}

export interface SkillPoint { name: string; self: number; verified: number; by: number; pct?: boolean }
export interface Flag {
  id: string; target: "Students" | "Companies" | "Review requests"; name: string; who: string; subjectId: string;
  signal: "Big gap" | "Near lock" | "Locked" | "Rates everyone lower" | "Big swings" | "Review request" | "No-show";
  detail: string; strikes: string; at: string; skills?: SkillPoint[]; timeline: { at: string; text: string; down?: boolean }[];
  status: "Open" | "Closed"; decision?: string; studentNote?: string;
}

export interface FeedbackItem {
  id: string; author: string; authorKind: "Student" | "Company"; authorId: string; subject: string; subjectId: string;
  rating: number; text: string; flags: string[]; status: "Pending" | "Flagged" | "Published" | "Hidden";
  at: string; relation: string; authorWritten: number; authorRejected: number; edited?: boolean; decision?: string;
}

export interface TechSkill { id: string; name: string; category: string; aliases: string[]; students: number; roles: number }
export interface Interest { id: string; name: string; category: string; aliases: string[]; skills: string[]; students: number }
export interface Suggestion { id: string; kind: "Skill" | "Interest"; text: string; count: number; firstAt: string; status: "Open" | "Added" | "Mapped" | "Dismissed"; mappedTo?: string; track?: string }

export interface Rule {
  id: string; group: "Verification risk" | "Feedback flags" | "Credibility" | "Dashboard alerts";
  name: string; check: string; value: number | string; unit?: string; on: boolean; matched: number; shows: string;
}

export interface LogLine {
  id: string; at: string; actor: string; actorKind: "Admin" | "Company" | "Student" | "System";
  action: string; target: string; reason?: string; page: string; link?: string; kind: "Admin actions" | "System" | "Sign-ins" | "Warnings";
}

interface State {
  role: AdminRole;
  companies: CompanyApp[]; students: StudentUser[]; companyUsers: CompanyUser[]; admins: AdminUser[];
  accountRequests: AccountRequest[]; notes: Note[]; uniRequests?: UniRequest[];
  statusRequests: StatusRequest[]; unlocks: UnlockRequest[];
  reports: Report[]; flags: Flag[]; feedback: FeedbackItem[];
  skills: TechSkill[]; interests: Interest[]; suggestions: Suggestion[];
  rules: Rule[]; logs: LogLine[]; domains: string[];
  ratings: InterviewRating[]; trainings: TrainingRecord[];
  studentDocs: StudentDoc[]; late: LateItem[];
}

// ---------- seed ----------
const COMPANIES: CompanyApp[] = [
  { id: "v1", name: "Nimbus Labs", industry: "Cloud", city: "Amman", size: "11-50", email: "hr@nimbuslabs.io", website: "nimbuslabs.io", submittedAt: "2026-05-13T09:10", status: "Pending", docs: { licence: true, tax: true, profile: true } },
  { id: "v2", name: "QuickHire Jo", industry: "Recruiting", city: "Zarqa", size: "1-10", email: "quickhire.jo@gmail.com", website: "quickhire.jo", submittedAt: "2026-05-14T15:40", status: "Pending", docs: { licence: true, tax: false, profile: true } },
  { id: "v3", name: "Orbit Fintech", industry: "Finance", city: "Amman", size: "51-200", email: "talent@orbitpay.com", website: "orbitfintech.com", submittedAt: "2026-05-16T11:00", status: "Pending", docs: { licence: true, tax: true, profile: true } },
  { id: "v4", name: "Stellar Cloud Solutions", industry: "Cloud", city: "Irbid", size: "11-50", email: "jobs@stellarcloud.io", website: "stellarcloud.io", submittedAt: "2026-05-15T08:30", status: "Pending", docs: { licence: true, tax: true, profile: false } },
  { id: "v5", name: "Petra Health", industry: "Health tech", city: "Amman", size: "201-500", email: "careers@petrahealth.jo", website: "petrahealth.jo", submittedAt: "2026-05-17T07:45", status: "Pending", docs: { licence: true, tax: true, profile: true } },
  { id: "v6", name: "Wadi Robotics", industry: "Hardware", city: "Aqaba", size: "11-50", email: "info@wadirobotics.com", website: "wadirobotics.com", submittedAt: "2026-05-10T10:00", status: "Needs info", docs: { licence: true, tax: false, profile: true }, missing: ["Tax number"] },
  { id: "v7", name: "Cedar Analytics", industry: "Data", city: "Amman", size: "11-50", email: "team@cedaranalytics.co", website: "cedaranalytics.co", submittedAt: "2026-05-08T12:00", status: "Pending", docs: { licence: true, tax: true, profile: true }, missing: ["Business licence"], answeredAt: "2026-05-16T18:20" },
  { id: "v8", name: "BrightLabs", industry: "Software", city: "Amman", size: "51-200", email: "hr@brightlabs.dev", website: "brightlabs.dev", submittedAt: "2026-04-28T09:00", status: "Approved", docs: { licence: true, tax: true, profile: true }, reason: "All documents valid." },
  { id: "v9", name: "Fast Cash Jobs", industry: "Unknown", city: "Amman", size: "1-10", email: "fastcash@yahoo.com", website: "fastcashjobs.net", submittedAt: "2026-05-02T09:00", status: "Rejected", docs: { licence: false, tax: false, profile: false }, reason: "Documents missing or not valid" },
];

const STUDENTS: StudentUser[] = [
  { id: "s1", userType: "University student", verification: "Verified student", name: "Alex Chen", email: "alex.chen@ju.edu.jo", university: "University of Jordan", gradYear: 2027, status: "Active", strength: 82, applications: 6, lastSignIn: "2026-05-17T08:12", joinedAt: "2026-03-02", history: [{ at: "2026-03-02", text: "Signed up" }, { at: "2026-03-03", text: "Finished assessment" }] },
  { id: "s2", userType: "University student", verification: "Verified student", name: "Elena Rodriguez", email: "elena.r@psut.edu.jo", university: "PSUT", gradYear: 2026, status: "In training", strength: 91, applications: 4, lastSignIn: "2026-05-16T19:40", joinedAt: "2026-02-11", history: [{ at: "2026-02-11", text: "Signed up" }, { at: "2026-04-01", text: "Moved to In training by DataPulse" }] },
  { id: "s3", userType: "University student", verification: "Not verified", name: "Omar Haddad", email: "omar.h@ju.edu.jo", university: "University of Jordan", gradYear: 2027, status: "Active", strength: 74, applications: 9, lastSignIn: "2026-05-17T10:05", joinedAt: "2026-05-03", history: [{ at: "2026-05-03", text: "Signed up" }] },
  { id: "s4", userType: "Recent graduate", verification: "Verified graduate", name: "Lina Saleh", email: "lina.saleh@yu.edu.jo", university: "Yarmouk University", gradYear: 2026, status: "Active", strength: 68, applications: 5, lastSignIn: "2026-05-15T13:22", joinedAt: "2026-04-20", history: [{ at: "2026-04-20", text: "Signed up" }] },
  { id: "s5", userType: "Course learner", verification: "Not verified", name: "Yazan Khalil", email: "yazan.k@just.edu.jo", university: "JUST", gradYear: 2028, status: "Active", strength: 55, applications: 2, lastSignIn: "2026-05-14T09:00", joinedAt: "2026-05-12", history: [{ at: "2026-05-12", text: "Signed up" }] },
  { id: "s6", userType: "University student", verification: "Verified student", name: "Sara Nasser", email: "sara.n@psut.edu.jo", university: "PSUT", gradYear: 2027, status: "Active", strength: 79, applications: 7, lastSignIn: "2026-05-16T21:10", joinedAt: "2026-03-15", history: [{ at: "2026-03-15", text: "Signed up" }] },
  { id: "s7", userType: "Career switcher", verification: "Not verified", name: "Ahmad Odeh", email: "ahmad.odeh@hu.edu.jo", university: "Hashemite University", gradYear: 2026, status: "Suspended", strength: 61, applications: 3, lastSignIn: "2026-05-05T11:00", joinedAt: "2026-02-01", suspendedUntil: "2026-05-24", history: [{ at: "2026-02-01", text: "Signed up" }, { at: "2026-05-10", text: "Suspended for 14 days: repeated no-shows" }] },
  { id: "s8", userType: "University student", verification: "Not verified", name: "Rania Ziad", email: "rania.z@ju.edu.jo", university: "University of Jordan", gradYear: 2028, status: "Active", strength: 40, applications: 0, lastSignIn: "2026-05-16T17:00", joinedAt: "2026-05-14", history: [{ at: "2026-05-14", text: "Signed up" }] },
];

const COMPANY_USERS: CompanyUser[] = [
  { id: "c1", name: "Stellar Cloud", email: "hr@stellarcloud.com", city: "Amman", industry: "Cloud", status: "Active", openRoles: 3, rating: 4.6, verifiedAt: "2026-01-14", weight: 1, difficulty: 3, lastSignIn: "2026-05-17T09:30", joinedAt: "2026-01-10", history: [{ at: "2026-01-14", text: "Verified" }] },
  { id: "c2", name: "DataPulse", email: "talent@datapulse.io", city: "Amman", industry: "Data", status: "Active", openRoles: 2, rating: 3.9, verifiedAt: "2026-02-02", weight: 0.6, difficulty: 4, lastSignIn: "2026-05-16T15:00", joinedAt: "2026-01-28", history: [{ at: "2026-02-02", text: "Verified" }] },
  { id: "c3", name: "TechNova", email: "jobs@technova.jo", city: "Irbid", industry: "Software", status: "Active", openRoles: 4, rating: 4.2, verifiedAt: "2026-02-20", weight: 1, difficulty: 3, lastSignIn: "2026-05-15T12:00", joinedAt: "2026-02-15", history: [{ at: "2026-02-20", text: "Verified" }] },
  { id: "c4", name: "BrightLabs", email: "hr@brightlabs.dev", city: "Amman", industry: "Software", status: "Active", openRoles: 1, rating: 3.4, verifiedAt: "2026-05-01", weight: 0.75, difficulty: 2, lastSignIn: "2026-05-14T10:00", joinedAt: "2026-04-28", history: [{ at: "2026-05-01", text: "Verified" }] },
];

const ADMINS: AdminUser[] = [
  { id: "a1", name: "System Admin", email: "admin@matchline.jo", role: "Admin", lastSignIn: "2026-05-17T08:00" },
  { id: "a2", name: "Hala Mansour", email: "hala@matchline.jo", role: "Admin", lastSignIn: "2026-05-16T16:20" },
];

const ACCOUNT_REQUESTS: AccountRequest[] = [
  { id: "ar1", userId: "s8", kind: "Student", name: "Rania Ziad", reason: "I made a second account by mistake.", at: "2026-05-15T10:00", status: "Pending" },
  { id: "ar2", userId: "c4", kind: "Company", name: "BrightLabs", reason: "We are closing our internship programme this year.", at: "2026-05-16T14:00", status: "Pending" },
];

const STATUS_REQUESTS: StatusRequest[] = [
  { id: "sr1", studentId: "s2", student: "Elena Rodriguez", current: "In training", requested: "Active", company: "DataPulse", companyId: "c2", role: "Data Science Intern", reason: "My training ended on May 10 and my status was not updated.", at: "2026-05-14T10:30", companyReply: "Confirmed", status: "Pending" },
  { id: "sr2", studentId: "s1", student: "Alex Chen", current: "Matched", requested: "Active", company: "Stellar Cloud", companyId: "c1", role: "Frontend Intern", reason: "The company cancelled the training before it started.", at: "2026-05-13T09:00", companyReply: "Waiting", status: "Pending" },
  { id: "sr3", studentId: "s6", student: "Sara Nasser", current: "Active", requested: "In training", company: "TechNova", companyId: "c3", role: "QA Intern", reason: "I started training at TechNova on May 12.", at: "2026-05-16T12:00", companyReply: "Waiting", status: "Pending" },
];

const UNLOCKS: UnlockRequest[] = [
  { id: "ul1", studentId: "s6", student: "Sara Nasser", skill: "Python", lockedAt: 6, self: 9, at: "2026-05-15T16:00",
    history: [{ at: "2026-03-20", text: "TechNova lowered Python 9 → 7", down: true }, { at: "2026-04-10", text: "Sara raised Python 7 → 9" }, { at: "2026-04-28", text: "DataPulse lowered Python 9 → 6", down: true }, { at: "2026-05-02", text: "Sara raised Python 6 → 8" }, { at: "2026-05-11", text: "BrightLabs lowered Python 8 → 6. Skill locked (3 of 3).", down: true }],
    newEvidence: ["github.com/saran/ml-pipeline", "kaggle.com/saranasser"], status: "Pending" },
];

const REPORTS: Report[] = [
  { id: "r1", kind: "Evidence", sub: "Evidence not valid", from: "DataPulse", fromId: "c2", against: "Omar Haddad", againstId: "s3", at: "2026-05-15T17:00",
    text: "The repository was created two days before the interview and the commits are copied from a public tutorial.",
    evidence: { skill: "React", level: 9, links: ["github.com/omarh/shop-dashboard", "omarh.dev/projects"], interview: "May 14", companyReason: "Not the student's work" }, status: "Open" },
  { id: "r2", kind: "Evidence", sub: "Appeal", from: "Lina Saleh", fromId: "s4", against: "Stellar Cloud", againstId: "c1", at: "2026-05-16T09:30",
    text: "The link was broken because I renamed the repository. It works now: github.com/linasaleh/sql-reports.",
    evidence: { skill: "SQL", level: 8, links: ["github.com/linasaleh/sql-reports"], interview: "May 9", companyReason: "Broken link" }, status: "Open", appeal: true },
  { id: "r3", kind: "Feedback disputes", sub: "Request a review", from: "Yazan Khalil", fromId: "s5", against: "TechNova", againstId: "c3", at: "2026-05-14T11:00",
    text: "The feedback says I did not show up, but the interview was moved and I was never told.", quote: "Candidate did not attend the interview and did not apologise.", status: "Open" },
  { id: "r4", kind: "Feedback disputes", sub: "Report to Admin", from: "Stellar Cloud", fromId: "c1", against: "Alex Chen", againstId: "s1", at: "2026-05-16T13:00",
    text: "The student's public review names our interviewer and is not accurate.", quote: "The interviewer Sami was rude and clearly did not read my CV.", status: "Open" },
  { id: "r5", kind: "Company reports", sub: "Report company", from: "Sara Nasser", fromId: "s6", against: "BrightLabs", againstId: "c4", at: "2026-05-12T08:40",
    text: "They asked me to build a full feature for free as a 'test task' and then closed the role.", status: "Open" },
  { id: "r7", kind: "Company reports", sub: "Offer withdrawn", from: "Matchline (automatic)", fromId: "admin", against: "BrightLabs", againstId: "c4", at: "2026-05-15T15:00",
    text: "BrightLabs pulled Lina Saleh's accepted offer (Data Intern). Reason given: \"Budget for the role was cancelled.\" Lina had declined another offer on May 12.", status: "Open" },
  { id: "r6", kind: "Student reports", sub: "Report student", from: "TechNova", fromId: "c3", against: "Ahmad Odeh", againstId: "s7", at: "2026-05-09T10:00",
    text: "Missed two scheduled interviews without notice.", status: "Closed", decision: "Suspend", reason: "Second no-show this month. Suspended for 14 days." },
];

const FLAGS: Flag[] = [
  { id: "f1", target: "Students", name: "Omar Haddad", who: "University of Jordan · Frontend", subjectId: "s3", signal: "Big gap", detail: "React: rated 9, company gave 4", strikes: "2 of 3", at: "2026-05-15T17:00",
    skills: [{ name: "React", self: 9, verified: 4, by: 2 }, { name: "TypeScript", self: 8, verified: 7, by: 1 }, { name: "CSS", self: 7, verified: 7, by: 2 }, { name: "Teamwork", self: 85, verified: 55, by: 2, pct: true }],
    timeline: [{ at: "May 15", text: "DataPulse lowered React 9 → 4 after interview. \"Could not explain hooks.\"", down: true }, { at: "May 08", text: "Omar raised React 6 → 9 (no new evidence)" }, { at: "Apr 22", text: "Stellar Cloud lowered React 8 → 6", down: true }, { at: "Apr 02", text: "BrightLabs verified CSS 7" }], status: "Open" },
  { id: "f2", target: "Students", name: "Lina Saleh", who: "Yarmouk University · Data", subjectId: "s4", signal: "Near lock", detail: "SQL lowered by 2 companies", strikes: "2 of 3", at: "2026-05-13T10:00",
    skills: [{ name: "SQL", self: 8, verified: 6, by: 2 }, { name: "Python", self: 7, verified: 7, by: 1 }, { name: "Attention to detail", self: 80, verified: 70, by: 2, pct: true }],
    timeline: [{ at: "May 09", text: "Stellar Cloud lowered SQL 8 → 6", down: true }, { at: "Apr 30", text: "Lina raised SQL 6 → 8" }, { at: "Apr 18", text: "DataPulse lowered SQL 8 → 6", down: true }], status: "Open" },
  { id: "f3", target: "Students", name: "Yazan Khalil", who: "JUST · Backend", subjectId: "s5", signal: "Big gap", detail: "Teamwork: 85% vs company 40%", strikes: "1 of 3", at: "2026-05-16T12:00",
    skills: [{ name: "Teamwork", self: 85, verified: 40, by: 1, pct: true }, { name: "Node.js", self: 7, verified: 6, by: 1 }],
    timeline: [{ at: "May 16", text: "TechNova rated Teamwork 40% after interview", down: true }], status: "Open" },
  { id: "f4", target: "Students", name: "Sara Nasser", who: "PSUT · Data", subjectId: "s6", signal: "Locked", detail: "Python locked at 6 (verified)", strikes: "3 of 3", at: "2026-05-11T10:00",
    skills: [{ name: "Python", self: 9, verified: 6, by: 3 }, { name: "SQL", self: 7, verified: 7, by: 2 }],
    timeline: [{ at: "May 11", text: "BrightLabs lowered Python 8 → 6. Locked.", down: true }, { at: "May 02", text: "Sara raised Python 6 → 8" }, { at: "Apr 28", text: "DataPulse lowered Python 9 → 6", down: true }], status: "Open" },
  { id: "f5", target: "Companies", name: "DataPulse", who: "Data · Amman", subjectId: "c2", signal: "Rates everyone lower", detail: "18 of 20 ratings below the student's level", strikes: "Last 60 days", at: "2026-05-14T09:00",
    timeline: [{ at: "May 15", text: "Lowered Omar Haddad React 9 → 4", down: true }, { at: "May 02", text: "Lowered Lina Saleh SQL 8 → 6", down: true }, { at: "Apr 28", text: "Lowered Sara Nasser Python 9 → 6", down: true }], status: "Open" },
  { id: "f6", target: "Companies", name: "BrightLabs", who: "Software · Amman", subjectId: "c4", signal: "Big swings", detail: "Same skill rated 9 and 3 for similar students", strikes: "Last 30 days", at: "2026-05-11T09:00",
    timeline: [{ at: "May 11", text: "Rated Python 3 for a student with 3 verified 7s", down: true }, { at: "May 06", text: "Rated Python 9 for a student with no verification" }], status: "Open" },
  { id: "f7", target: "Review requests", name: "Alex Chen", who: "University of Jordan · Frontend", subjectId: "s1", signal: "Review request", detail: "Asks to review Communication 45% from Stellar Cloud", strikes: "—", at: "2026-05-16T18:00",
    skills: [{ name: "Spoken communication", self: 78, verified: 45, by: 1, pct: true }],
    timeline: [{ at: "May 16", text: "Stellar Cloud rated Spoken communication 45% after interview", down: true }], status: "Open",
    studentNote: "The interview was in English and they did not let me answer in Arabic when I asked. Other companies rated me 75%." },
  { id: "f8", target: "Students", name: "Ahmad Odeh", who: "Hashemite University · Business", subjectId: "s7", signal: "No-show", detail: "Missed 2 interviews in 90 days without notice", strikes: "2 in 90 days", at: "2026-05-09T10:00",
    timeline: [{ at: "May 09", text: "Did not attend TechNova interview (no notice)", down: true }, { at: "Apr 21", text: "Did not attend BrightLabs interview (no notice)", down: true }], status: "Open" },
  { id: "f9", target: "Companies", name: "BrightLabs", who: "Software · Amman", subjectId: "c4", signal: "No-show", detail: "Cancelled 2 interviews less than 24 hours before", strikes: "Last 90 days", at: "2026-05-13T09:00",
    timeline: [{ at: "May 13", text: "Cancelled Lina Saleh's interview 3 hours before", down: true }, { at: "Apr 30", text: "Did not join Omar Haddad's interview", down: true }], status: "Open" },
];

const FEEDBACK: FeedbackItem[] = [
  { id: "fb1", author: "Alex Chen", authorKind: "Student", authorId: "s1", subject: "Stellar Cloud", subjectId: "c1", rating: 2, text: "The interviewer was late and the role description did not match the questions. Call me on 0791234567 if you want details.", flags: ["Personal info"], status: "Flagged", at: "2026-05-16T10:00", relation: "Had an interview on May 12", authorWritten: 3, authorRejected: 0 },
  { id: "fb2", author: "DataPulse", authorKind: "Company", authorId: "c2", subject: "Lina Saleh", subjectId: "s4", rating: 1, text: "", flags: ["1 of 5 with no comment"], status: "Flagged", at: "2026-05-15T15:00", relation: "Had an interview on May 2", authorWritten: 14, authorRejected: 2 },
  { id: "fb3", author: "Omar Haddad", authorKind: "Student", authorId: "s3", subject: "DataPulse", subjectId: "c2", rating: 1, text: "Worst company ever, total idiots.", flags: ["Blocked words", "3 negative this week"], status: "Flagged", at: "2026-05-16T21:00", relation: "Had an interview on May 14", authorWritten: 4, authorRejected: 1 },
  { id: "fb4", author: "TechNova", authorKind: "Company", authorId: "c3", subject: "Sara Nasser", subjectId: "s6", rating: 5, text: "Clear thinker, asked good questions about our test setup.", flags: [], status: "Published", at: "2026-05-13T09:00", relation: "Had an interview on May 10", authorWritten: 9, authorRejected: 0 },
  { id: "fb5", author: "Elena Rodriguez", authorKind: "Student", authorId: "s2", subject: "DataPulse", subjectId: "c2", rating: 4, text: "Good mentoring, a bit slow to reply to emails.", flags: [], status: "Published", at: "2026-05-11T09:00", relation: "In training since Apr 1", authorWritten: 1, authorRejected: 0 },
  { id: "fb6", author: "Sara Nasser", authorKind: "Student", authorId: "s6", subject: "BrightLabs", subjectId: "c4", rating: 2, text: "They used the test task as free work.", flags: [], status: "Pending", at: "2026-05-17T08:00", relation: "Had an interview on May 6", authorWritten: 2, authorRejected: 0 },
];

const SKILLS: TechSkill[] = [
  { id: "k1", name: "JavaScript", category: "Frontend", aliases: ["JS", "Javascript", "ECMAScript"], students: 412, roles: 38 },
  { id: "k2", name: "React", category: "Frontend", aliases: ["React.js", "ReactJS"], students: 288, roles: 31 },
  { id: "k3", name: "TypeScript", category: "Frontend", aliases: ["TS"], students: 164, roles: 22 },
  { id: "k4", name: "SQL", category: "Data", aliases: ["MySQL", "PostgreSQL", "T-SQL"], students: 96, roles: 40 },
  { id: "k5", name: "Python", category: "Data", aliases: ["Python3", "py"], students: 301, roles: 27 },
  { id: "k6", name: "Docker", category: "Cloud & DevOps", aliases: ["Containers"], students: 58, roles: 18 },
  { id: "k7", name: "AWS", category: "Cloud & DevOps", aliases: ["Amazon Web Services"], students: 44, roles: 15 },
  { id: "k8", name: "Linux", category: "Cloud & DevOps", aliases: ["Ubuntu", "Bash"], students: 120, roles: 16 },
  { id: "k9", name: "Kubernetes", category: "Cloud & DevOps", aliases: ["K8s"], students: 12, roles: 9 },
  { id: "k10", name: "Node.js", category: "Backend", aliases: ["Node", "NodeJS"], students: 190, roles: 20 },
  { id: "k11", name: "Figma", category: "Design", aliases: [], students: 140, roles: 8 },
  { id: "k12", name: "Java", category: "Backend", aliases: [], students: 230, roles: 12 },
];
const INTERESTS: Interest[] = [
  { id: "i1", name: "Cloud", category: "Infrastructure", aliases: ["Cloud computing", "AWS/Azure"], skills: ["AWS", "Docker", "Linux", "Kubernetes"], students: 133 },
  { id: "i2", name: "Data science", category: "Data", aliases: ["ML", "Machine learning", "AI"], skills: ["Python", "SQL"], students: 210 },
  { id: "i3", name: "Frontend", category: "Web", aliases: ["UI development"], skills: ["JavaScript", "React", "TypeScript"], students: 260 },
  { id: "i4", name: "Product design", category: "Design", aliases: ["UX", "UI/UX"], skills: ["Figma"], students: 98 },
  { id: "i5", name: "Cybersecurity", category: "Infrastructure", aliases: ["Security", "InfoSec"], skills: ["Linux"], students: 87 },
];
const SUGGESTIONS: Suggestion[] = [
  { id: "g1", kind: "Skill", text: "Next.js", track: "cs", count: 23, firstAt: "2026-04-30", status: "Open" },
  { id: "g2", kind: "Skill", text: "Postgres", track: "se", count: 11, firstAt: "2026-05-04", status: "Open" },
  { id: "g3", kind: "Interest", text: "Game development", track: "cs", count: 17, firstAt: "2026-05-01", status: "Open" },
  { id: "g4", kind: "Skill", text: "Tailwind", track: "se", count: 9, firstAt: "2026-05-09", status: "Open" },
  { id: "g5", kind: "Interest", text: "DevOps", track: "net", count: 6, firstAt: "2026-05-12", status: "Open" },
];

const RULES: Rule[] = [
  { id: "ru1", group: "Verification risk", name: "Free email provider", check: "Company email uses gmail, yahoo, hotmail or outlook", value: "High", on: true, matched: 4, shows: "Verification risk badge" },
  { id: "ru2", group: "Verification risk", name: "Email domain differs from website", check: "Domain of the email is not the website domain", value: "Medium", on: true, matched: 6, shows: "Verification risk badge" },
  { id: "ru3", group: "Verification risk", name: "Missing document", check: "Licence, tax number or company profile not uploaded", value: "Medium", on: true, matched: 5, shows: "Verification risk badge" },
  { id: "ru4", group: "Feedback flags", name: "Blocked words", check: "Text contains a word from the blocked list", value: "28 words", on: true, matched: 7, shows: "Feedback → Flagged" },
  { id: "ru5", group: "Feedback flags", name: "Personal information", check: "Text contains a phone number or an email address", value: "On", on: true, matched: 3, shows: "Feedback → Flagged" },
  { id: "ru6", group: "Feedback flags", name: "Lowest rating, no comment", check: "Rating is 1 of 5 and the text is empty", value: 1, unit: "of 5", on: true, matched: 5, shows: "Feedback → Flagged" },
  { id: "ru7", group: "Feedback flags", name: "Many negative reviews", check: "Author wrote this many negative reviews in 7 days", value: 3, unit: "reviews", on: true, matched: 2, shows: "Feedback → Flagged" },
  { id: "ru8", group: "Credibility", name: "Big gap", check: "Company rating is lower than the student's own level by at least", value: 3, unit: "levels (or 30%)", on: true, matched: 11, shows: "Credibility → Students" },
  { id: "ru9", group: "Credibility", name: "Strikes before lock", check: "Raises lowered again by companies before the skill locks", value: 3, unit: "strikes", on: true, matched: 1, shows: "Credibility → Locked" },
  { id: "ru10", group: "Credibility", name: "Company rates everyone lower", check: "Share of a company's ratings below the student's level, last 60 days", value: 60, unit: "%", on: true, matched: 1, shows: "Credibility → Companies" },
  { id: "ru11", group: "Dashboard alerts", name: "Students waiting with no reply", check: "Applied and no reply from the company for", value: 7, unit: "days", on: true, matched: 14, shows: "Dashboard health strip" },
  { id: "ru12", group: "Dashboard alerts", name: "Interview with no decision", check: "Interview done and no decision for", value: 5, unit: "days", on: true, matched: 6, shows: "Dashboard health strip" },
  { id: "ru13", group: "Dashboard alerts", name: "Role closing with open seats", check: "Deadline within this many days and seats still open", value: 3, unit: "days", on: true, matched: 2, shows: "Dashboard alert strip" },
  { id: "ru15", group: "Credibility", name: "No-show", check: "Missed or cancelled-late interviews (students and companies) within the no-show window", value: 2, unit: "no-shows", on: true, matched: 2, shows: "Credibility → No-show" },
  { id: "ru16", group: "Dashboard alerts", name: "Late training review", check: "Training finished and no company review for", value: 14, unit: "days", on: true, matched: 1, shows: "Dashboard queue, company page" },
  { id: "ru17", group: "Dashboard alerts", name: "Offer withdrawn after acceptance", check: "A company pulls an accepted offer", value: "Always", on: true, matched: 1, shows: "Reports → Company reports" },
  { id: "ru14", group: "Dashboard alerts", name: "Case waiting too long", check: "Any admin case waiting longer than", value: 48, unit: "hours", on: true, matched: 6, shows: "Dashboard alert strip, red tags" },
];

const LOGS: LogLine[] = [
  { id: "l1", at: "2026-05-17T08:00", actor: "System Admin", actorKind: "Admin", action: "Signed in", target: "—", page: "Sign-in", kind: "Sign-ins" },
  { id: "l2", at: "2026-05-16T18:00", actor: "System", actorKind: "System", action: "Opened review request", target: "Alex Chen", page: "Credibility", link: "/admin/credibility?tab=Review+requests", kind: "System" },
  { id: "l3", at: "2026-05-15T17:00", actor: "DataPulse", actorKind: "Company", action: "Marked evidence not valid", target: "Omar Haddad · React", page: "Reports", link: "/admin/reports?tab=Evidence", kind: "Admin actions" },
  { id: "l4", at: "2026-05-11T10:00", actor: "System", actorKind: "System", action: "Locked skill (3 of 3)", target: "Sara Nasser · Python", page: "Credibility", link: "/admin/credibility", kind: "Warnings" },
  { id: "l5", at: "2026-05-10T09:30", actor: "System Admin", actorKind: "Admin", action: "Suspended for 14 days", target: "Ahmad Odeh", reason: "Second no-show this month.", page: "Reports", link: "/admin/users?u=s7", kind: "Admin actions" },
  { id: "l6", at: "2026-05-02T11:00", actor: "System Admin", actorKind: "Admin", action: "Rejected company", target: "Fast Cash Jobs", reason: "Documents missing or not valid", page: "Verification", link: "/admin/verification?tab=Rejected", kind: "Admin actions" },
  { id: "l7", at: "2026-05-01T10:00", actor: "Hala Mansour", actorKind: "Admin", action: "Approved company", target: "BrightLabs", reason: "All documents valid.", page: "Verification", link: "/admin/verification?tab=Approved", kind: "Admin actions" },
];

const R = (id: string, companyId: string, student: string, studentId: string, role: string, at: string, decision: "Offer" | "Not selected", skills: InterviewRating["skills"], reason?: string): InterviewRating =>
  ({ id, companyId, student, studentId, role, at, decision, skills, reason });
const RATINGS: InterviewRating[] = [
  R("ir1", "c2", "Omar Haddad", "s3", "Frontend Intern", "2026-05-14", "Not selected", [{ skill: "React", verdict: "Weaker", gap: 4 }, { skill: "TypeScript", verdict: "Weaker", gap: 2 }], "Skill gap"),
  R("ir2", "c2", "Lina Saleh", "s4", "Data Intern", "2026-05-02", "Not selected", [{ skill: "SQL", verdict: "Weaker", gap: 2 }, { skill: "Python", verdict: "As described" }], "Skill gap"),
  R("ir3", "c2", "Sara Nasser", "s6", "Data Intern", "2026-04-28", "Not selected", [{ skill: "Python", verdict: "Weaker", gap: 3 }], "Skill gap"),
  R("ir4", "c2", "Elena Rodriguez", "s2", "Data Science Intern", "2026-03-20", "Offer", [{ skill: "Python", verdict: "As described" }, { skill: "SQL", verdict: "Weaker", gap: 1 }]),
  R("ir5", "c2", "Yazan Khalil", "s5", "Backend Intern", "2026-03-05", "Offer", [{ skill: "Node.js", verdict: "Weaker", gap: 1 }]),
  R("ir6", "c1", "Alex Chen", "s1", "Frontend Intern", "2026-05-12", "Offer", [{ skill: "React", verdict: "As described" }, { skill: "JavaScript", verdict: "Stronger" }]),
  R("ir7", "c1", "Lina Saleh", "s4", "Data Intern", "2026-05-09", "Not selected", [{ skill: "SQL", verdict: "Weaker", gap: 2 }], "Better fit found"),
  R("ir8", "c1", "Rania Ziad", "s8", "QA Intern", "2026-02-20", "Offer", [{ skill: "JavaScript", verdict: "As described" }]),
  R("ir9", "c3", "Sara Nasser", "s6", "QA Intern", "2026-05-10", "Offer", [{ skill: "Python", verdict: "As described" }]),
  R("ir10", "c4", "Sara Nasser", "s6", "Data Intern", "2026-05-11", "Not selected", [{ skill: "Python", verdict: "Weaker", gap: 3 }], "Skill gap"),
];
const TR = (id: string, companyId: string, student: string, studentId: string, role: string, ended: string, completion: TrainingRecord["completion"], performance: number, wouldHire: TrainingRecord["wouldHire"], reviewedOnTime = true): TrainingRecord =>
  ({ id, companyId, student, studentId, role, ended, completion, performance, wouldHire, reviewedOnTime });
const TRAININGS: TrainingRecord[] = [
  TR("t1", "c2", "Elena Rodriguez", "s2", "Data Science Intern", "2026-05-10", "Completed", 5, "Yes"),
  TR("t2", "c2", "Yazan Khalil", "s5", "Backend Intern", "2026-04-30", "Left early", 2, "No", false),
  TR("t3", "c1", "Rania Ziad", "s8", "QA Intern", "2026-04-15", "Left early", 2, "No"),
  TR("t4", "c1", "Alex Chen", "s1", "Frontend Intern", "2026-01-30", "Completed", 4, "Maybe"),
];

const CHK = (name: boolean | null, uni: boolean | null, sem: boolean | null, num: boolean | null, file: boolean | null) =>
  [{ label: "Name matches the account", ok: name }, { label: "University is approved", ok: uni }, { label: "Current semester", ok: sem }, { label: "Student number format, not used before", ok: num }, { label: "File not edited", ok: file }];
const STUDENT_DOCS: StudentDoc[] = [
  { id: "sd1", studentId: "s3", name: "Omar Haddad", university: "University of Jordan", document: "Enrollment certificate", at: "2026-05-15T11:00", reason: "Edited with image software (2nd try)", source: "Failed check", checks: CHK(true, true, true, true, false), status: "Pending" },
  { id: "sd2", studentId: "s8", name: "Rania Ziad", university: "University of Jordan", document: "Student ID card", at: "2026-05-16T09:20", reason: "Semester date not readable (2nd try)", source: "Failed check", checks: CHK(true, true, null, true, true), status: "Pending" },
  { id: "sd3", studentId: "s6", name: "Sara Nasser", university: "PSUT", document: "Enrollment certificate", at: "2026-05-14T16:00", reason: "Approved automatically, picked for review", source: "Random sample", checks: CHK(true, true, true, true, true), status: "Pending" },
];
const LATE: LateItem[] = [
  { id: "lt1", kind: "Interview decision", companyId: "c2", company: "DataPulse", student: "Yazan Khalil", due: "2026-05-12", status: "Open" },
  { id: "lt2", kind: "Training review", companyId: "c2", company: "DataPulse", student: "Yazan Khalil", due: "2026-05-14", status: "Open" },
];

const DOMAINS = ["ju.edu.jo", "psut.edu.jo", "yu.edu.jo", "just.edu.jo", "hu.edu.jo", "gju.edu.jo", "aau.edu.jo"];

const seed = (): State => ({
  role: "Admin", companies: COMPANIES, students: STUDENTS.map((s, i) => ({ ...s, track: s.track ?? ["Frontend development", "Data analysis", "Backend development", "UI/UX design"][i % 4], assessmentDone: s.assessmentDone ?? i % 3 !== 2, lockedSkills: s.lockedSkills ?? (i === 4 ? 1 : 0) })),
  companyUsers: COMPANY_USERS.map((c, i) => ({ ...c, sectorId: c.sectorId ?? (["Cloud", "Data", "Software"].includes(c.industry) ? "software" : c.industry === "Finance" ? "fintech" : "consulting"), size: c.size ?? ["11-50", "51-200", "1-10", "201-500"][i % 4] })), admins: ADMINS,
  uniRequests: [
    { id: "ur1", name: "Applied Science Private University", domain: "asu.edu.jo", email: "sara.k@asu.edu.jo", at: "2026-05-11T10:20", status: "Pending" },
    { id: "ur2", name: "Middle East University", domain: "meu.edu.jo", email: "omar.n@meu.edu.jo", at: "2026-05-12T14:05", status: "Pending" },
  ],
  accountRequests: ACCOUNT_REQUESTS, notes: [{ id: "n1", userId: "s7", by: "System Admin", at: "2026-05-10T09:35", text: "Called the student; they said they had exams. Check again after the suspension ends." }],
  statusRequests: STATUS_REQUESTS, unlocks: UNLOCKS, reports: REPORTS, flags: FLAGS, feedback: FEEDBACK,
  skills: SKILLS, interests: INTERESTS, suggestions: SUGGESTIONS, rules: RULES, logs: LOGS, domains: DOMAINS,
  ratings: RATINGS, trainings: TRAININGS, studentDocs: STUDENT_DOCS, late: LATE,
});

// ---------- store ----------
const KEY = "matchline-admin-v1";
let state: State = (() => {
  try { const raw = JSON.parse(localStorage.getItem(KEY) ?? "null"); if (raw?.companies && raw?.rules && raw?.ratings && raw?.studentDocs) return raw as State; } catch { /* storage blocked */ }
  return seed();
})();
const subs = new Set<() => void>();
function set(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
export function useAdmin() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}
export const getAdmin = () => state;

// ---------- API mode ----------
// The backend fills the queues; decisions go to the backend, which writes the audit line and
// sends the notifications, then the queues load again. Nothing here is saved on the device.
export interface AdminRemote {
  company(id: string, decision: "approve" | "reject" | "more_info", reason: string): Promise<unknown>;
  call(id: string, outcome: "done" | "no_answer" | "call_back", notes: string, callBackAt?: string): Promise<unknown>;
  studentDoc(id: string, approve: boolean, reason: string): Promise<unknown>;
  request(id: string, approve: boolean, reason: string): Promise<unknown>;
  report(id: string, decision: "action_taken" | "no_action", reason: string, hideReview: boolean): Promise<unknown>;
  review(id: string, action: "hide" | "publish", reason: string): Promise<unknown>;
  remind(id: string, reason: string): Promise<unknown>;
  // Phase 2: people, the company track record and credibility.
  suspend(id: string, kind: "Student" | "Company", length: string, reason: string): Promise<unknown>;
  reactivate(id: string, kind: "Student" | "Company", reason: string): Promise<unknown>;
  person(id: string, action: "reset-password" | "warn" | "notes", body?: Record<string, string>): Promise<unknown>;
  weight(id: string, weight: number, difficulty: number, reason: string): Promise<unknown>;
  flag(key: string, decision: string, reason: string): Promise<unknown>;
  unlock(id: string, action: "unlock" | "keep", reason: string): Promise<unknown>;
  rules(map: Record<string, { on: boolean; value: number | string }>, what: string): Promise<unknown>;
  uniAdd(id: string, body: { name: string; nameAr: string; domain: string }): Promise<unknown>;
  uniDecline(id: string, reason: string): Promise<unknown>;
}
let remote: AdminRemote | null = null;
export const setAdminRemote = (r: AdminRemote) => { remote = r; };
export const adminApiMode = () => !!remote;
/** Platform numbers from the backend dashboard (API mode). */
export let platform: { students: number; newStudents: number; verifiedCompanies: number; activeCompanies: number; suspended: number; activeTrainings: number; applicationsWeek: number; interviewsWeek: number; assessment: { started: number; finished: number }; health?: { noReply: number; noDecision: number; closing: number; funnel: { label: string; n: number }[] } } | null = null;
export function loadAdminFromApi(patch: Partial<State>, p?: typeof platform) {
  if (p) platform = p;
  state = { ...state, ...patch };
  subs.forEach((s) => s());
}
/** Rule switches and values saved on the server (GET /settings "rules"). */
export function applyServerRules(saved: Record<string, { on: boolean; value: number | string }>) {
  loadAdminFromApi({ rules: state.rules.map((r) => (saved[r.id] ? { ...r, on: saved[r.id].on, value: saved[r.id].value } : r)) });
}
export function resetAdmin() { set(() => seed()); }

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const stamp = () => { const d = new Date(); return `${MOCK_TODAY}T${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
const actorName = () => "System Admin";

interface Notify { to: string; subject: string; body: string }
/** Every admin decision: an Audit Log line plus a notification to each person involved. */
function act(s: State, { action, target, reason, page, link, notify = [], kind = "Admin actions" }: {
  action: string; target: string; reason?: string; page: string; link?: string; notify?: Notify[]; kind?: LogLine["kind"];
}): State {
  for (const n of notify) addAdminMessage({ recipientUserId: userIdFor(n.to), senderAdminId: "admin-system", senderLabel: "Matchline admin", subject: n.subject, body: n.body });
  return { ...s, logs: [{ id: uid("l"), at: stamp(), actor: actorName(), actorKind: "Admin", action, target, reason, page, link, kind }, ...s.logs] };
}
const upd = <T extends { id: string }>(list: T[], id: string, patch: Partial<T>) => list.map((x) => (x.id === id ? { ...x, ...patch } : x));

/** Audit log line for admin changes made in other stores (limits, taxonomy, sectors). */
export function logAdminAction(action: string, target: string, reason: string | undefined, page: string, link?: string) {
  set((s) => act(s, { action, target, reason, page, link }));
}

export function setRole(role: AdminRole) { set((s) => ({ ...s, role })); }

// Verification
export function riskOf(c: CompanyApp): { level: "High" | "Medium" | "Low"; reasons: string[] } {
  if (c.checks) { // API mode: the backend's automatic checks
    const failed = c.checks.filter((x) => !x.ok).map((x) => x.label);
    return { level: failed.length >= 2 ? "High" : failed.length === 1 ? "Medium" : "Low", reasons: failed };
  }
  const on = (id: string) => state.rules.find((r) => r.id === id)?.on;
  const reasons: string[] = [];
  let level: "High" | "Medium" | "Low" = "Low";
  const domain = c.email.split("@")[1] ?? "";
  if (on("ru1") && /gmail|yahoo|hotmail|outlook/.test(domain)) { reasons.push("Free email provider"); level = "High"; }
  else if (on("ru2") && !c.website.includes(domain.split(".").slice(-2)[0] ?? "")) { reasons.push("Email domain differs from website"); level = "Medium"; }
  if (on("ru3") && (!c.docs.licence || !c.docs.tax || !c.docs.profile)) { reasons.push("Missing document"); if (level === "Low") level = "Medium"; }
  return { level, reasons };
}
export function duplicateOf(c: CompanyApp): string | undefined {
  if (c.checks) return undefined; // API mode: the duplicate check is one of the backend checks
  const norm = (x: string) => x.toLowerCase().replace(/[^a-z]/g, "");
  const root = norm(c.name).slice(0, 8);
  const hit = state.companyUsers.find((u) => norm(u.name).slice(0, 8) === root || u.email.split("@")[1] === c.website);
  return hit && hit.name !== c.name ? hit.name : undefined;
}
export function decideCompany(id: string, decision: "Approved" | "Needs info" | "Rejected", reason: string, missing?: string[]) {
  if (remote) { void remote.company(id, decision === "Approved" ? "approve" : decision === "Rejected" ? "reject" : "more_info", missing?.length ? `${reason} Missing: ${missing.join(", ")}.` : reason); return; }
  set((s) => {
    const c = s.companies.find((x) => x.id === id)!;
    const next = { ...s, companies: upd(s.companies, id, { status: decision, reason, missing: decision === "Needs info" ? missing : c.missing, answeredAt: undefined }) };
    const verb = decision === "Approved" ? "Approved company" : decision === "Rejected" ? "Rejected company" : "Requested more info";
    const body = decision === "Approved" ? "Your company is verified. You can now post opportunities."
      : decision === "Rejected" ? `Your registration was not approved. Reason: ${reason}`
      : `We need more information before we can verify you: ${missing?.join(", ")}. ${reason}`;
    return act(next, { action: verb, target: c.name, reason, page: "Verification", link: `/admin/verification?tab=${encodeURIComponent(decision)}`, notify: [{ to: c.id, subject: `Verification: ${decision}`, body }] });
  });
}

// Users
export function suspendUser(id: string, kind: "Student" | "Company", length: "7 days" | "30 days" | "Permanent", reason: string) {
  if (remote) { void remote.suspend(id, kind, length, reason); return; }
  set((s) => {
    const until = length === "Permanent" ? undefined : (() => { const d = new Date(MOCK_TODAY); d.setDate(d.getDate() + (length === "7 days" ? 7 : 30)); return d.toISOString().slice(0, 10); })();
    const line = { at: MOCK_TODAY, text: `Suspended (${length}): ${reason}` };
    const next = kind === "Student"
      ? { ...s, students: s.students.map((u) => u.id === id ? { ...u, status: "Suspended" as const, suspendedUntil: until, history: [...u.history, line] } : u) }
      : { ...s, companyUsers: s.companyUsers.map((u) => u.id === id ? { ...u, status: "Suspended" as const, suspendedUntil: until, history: [...u.history, line] } : u) };
    const name = kind === "Student" ? s.students.find((u) => u.id === id)?.name : s.companyUsers.find((u) => u.id === id)?.name;
    return act(next, { action: `Suspended (${length})`, target: name ?? id, reason, page: "Users", link: `/admin/users?u=${id}`, notify: [{ to: id, subject: "Your account is suspended", body: `${length === "Permanent" ? "Your account is suspended." : `Your account is suspended until ${until}.`} Reason: ${reason}` }] });
  });
}
export function reactivateUser(id: string, kind: "Student" | "Company", reason: string) {
  if (remote) { void remote.reactivate(id, kind, reason); return; }
  set((s) => {
    const line = { at: MOCK_TODAY, text: `Reactivated: ${reason}` };
    const next = kind === "Student"
      ? { ...s, students: s.students.map((u) => u.id === id ? { ...u, status: "Active" as const, suspendedUntil: undefined, history: [...u.history, line] } : u) }
      : { ...s, companyUsers: s.companyUsers.map((u) => u.id === id ? { ...u, status: "Active" as const, suspendedUntil: undefined, history: [...u.history, line] } : u) };
    const name = kind === "Student" ? s.students.find((u) => u.id === id)?.name : s.companyUsers.find((u) => u.id === id)?.name;
    return act(next, { action: "Reactivated", target: name ?? id, reason, page: "Users", link: `/admin/users?u=${id}`, notify: [{ to: id, subject: "Your account is active again", body: reason }] });
  });
}
export function resetPassword(id: string, name: string) {
  if (remote) { void remote.person(id, "reset-password"); return; }
  set((s) => act(s, { action: "Sent password reset link", target: name, page: "Users", link: `/admin/users?u=${id}`, notify: [{ to: id, subject: "Reset your password", body: "An admin sent you a link to reset your password. It works for 24 hours." }] }));
}
export function addNote(userId: string, text: string) {
  if (remote) { void remote.person(userId, "notes", { text }); return; }
  set((s) => ({ ...s, notes: [{ id: uid("n"), userId, by: actorName(), at: stamp(), text }, ...s.notes] }));
}
const slugOf = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "university";
/** One click: add the university with its email domain; every waiting request for that domain closes and is emailed. */
export function addUniversityFromRequest(id: string, body: { name: string; nameAr: string; domain: string }) {
  if (remote) { void remote.uniAdd(id, body); return; }
  const domain = body.domain.trim().toLowerCase().replace(/^.*@/, "");
  setTaxonomy((t) => ({ ...t, universities: [...t.universities, { id: slugOf(body.name), name: body.name.trim(), nameAr: body.nameAr.trim(), documents: [], semester: { name: "", start: "", end: "" }, studentNumber: "", emailDomains: [domain] }] }));
  set((s) => act({ ...s, uniRequests: (s.uniRequests ?? []).map((r) => (r.status === "Pending" && (r.id === id || r.domain === domain || r.domain.endsWith(`.${domain}`)) ? { ...r, status: "Added" as const } : r)) }, {
    action: "Added university from a student request", target: body.name.trim(), reason: `@${domain}`, page: "Requests", link: "/admin/queue/requests?tab=universities",
  }));
}
export function declineUniRequest(id: string, reason: string) {
  if (remote) { void remote.uniDecline(id, reason); return; }
  set((s) => { const r = (s.uniRequests ?? []).find((x) => x.id === id)!;
    return act({ ...s, uniRequests: upd(s.uniRequests ?? [], id, { status: "Declined", decision: reason }) }, { action: "Declined a university request", target: r.name, reason, page: "Requests", link: "/admin/queue/requests?tab=universities" }); });
}
/** Demo: the sign-up form's request lands in the admin queue. */
export function submitUniRequest(name: string, email: string) {
  const domain = email.trim().toLowerCase().split("@")[1] ?? "";
  set((s) => ({ ...s, uniRequests: [{ id: uid("ur"), name: name.trim(), domain, email: email.trim().toLowerCase(), at: stamp(), status: "Pending" as const }, ...(s.uniRequests ?? [])] }));
}
export function decideAccount(id: string, decision: "Approved" | "Cancelled", reason: string) {
  if (remote) { void remote.request(id, decision === "Approved", reason); return; }
  set((s) => {
    const r = s.accountRequests.find((x) => x.id === id)!;
    return act({ ...s, accountRequests: upd(s.accountRequests, id, { status: decision, decision: reason }) }, {
      action: decision === "Approved" ? "Approved account deletion" : "Cancelled account deletion", target: r.name, reason, page: "Users", link: "/admin/users?tab=requests",
      notify: [{ to: r.userId, subject: decision === "Approved" ? "Your account will be deleted" : "Your delete request was cancelled", body: reason }],
    });
  });
}
export function setAdminRole(id: string, role: AdminRole) {
  set((s) => act({ ...s, admins: upd(s.admins, id, { role }) }, { action: `Changed role to ${role}`, target: s.admins.find((a) => a.id === id)?.name ?? id, page: "Settings" }));
}

// Company weight and difficulty (plan V2 admin 3)
export function companyStats(s: State, companyId: string) {
  const ratings = s.ratings.filter((r) => r.companyId === companyId);
  const trainings = s.trainings.filter((t) => t.companyId === companyId);
  const rated = ratings.flatMap((r) => r.skills);
  const lowered = rated.filter((k) => k.verdict === "Weaker").length;
  const loweredPct = rated.length ? Math.round((lowered / rated.length) * 100) : 0;
  // Interview accuracy: of the students it took after the interview, how many did well in training
  // (completed with 4-5). The backend defines the final formula; this mirrors its idea.
  const judged = trainings.length;
  const good = trainings.filter((t) => t.completion === "Completed" && t.performance >= 4).length;
  const accuracy = judged ? Math.round((good / judged) * 100) : null;
  const avgPerformance = judged ? trainings.reduce((n, t) => n + t.performance, 0) / judged : null;
  const onTime = judged ? Math.round((trainings.filter((t) => t.reviewedOnTime).length / judged) * 100) : null;
  // Suggested difficulty: lowers many skills but its hires do well = hard and fair.
  const suggested = loweredPct >= 60 && (avgPerformance ?? 0) >= 4 ? 4 : loweredPct >= 60 ? 3 : loweredPct >= 35 ? 3 : 2;
  const suggestedWhy = `Lowers ${loweredPct}% of the skills it rates${avgPerformance !== null ? `; its hires average ${avgPerformance.toFixed(1)}/5 in training` : "; no training results yet"}.`;
  const score = (accuracy ?? 60) * 0.5 + (onTime ?? 60) * 0.2 + Math.min(100, ratings.length * 8) * 0.3;
  const strength = score >= 85 ? "Very strong" : score >= 70 ? "Strong" : score >= 55 ? "Average" : score >= 40 ? "Below average" : "Low";
  return { ratings, trainings, rated: rated.length, loweredPct, accuracy, avgPerformance, onTime, suggested, suggestedWhy, strength,
    offers: ratings.filter((r) => r.decision === "Offer").length, enoughData: ratings.length >= getLimit("company.weight_review_after_interviews") };
}
export function setCompanyWeight(id: string, weight: number, difficulty: number, reason: string) {
  if (remote) { void remote.weight(id, weight, difficulty, reason); return; }
  set((s) => {
    const c = s.companyUsers.find((x) => x.id === id)!;
    const before = `weight ${c.weight ?? getLimit("company.new_weight")}, difficulty ${c.difficulty ?? "-"}`;
    return act({ ...s, companyUsers: upd(s.companyUsers, id, { weight, difficulty, history: [...c.history, { at: MOCK_TODAY, text: `Weight ${weight}, difficulty ${difficulty}: ${reason}` }] }) },
      { action: `Changed ${before} → weight ${weight}, difficulty ${difficulty}`, target: c.name, reason, page: "Companies", link: `/admin/companies/${id}` });
  });
}
export function warnUser(id: string, name: string, reason: string) {
  if (remote) { void remote.person(id, "warn", { reason }); return; }
  set((s) => act(s, { action: "Warned", target: name, reason, page: "Companies", link: `/admin/companies/${id}`, kind: "Warnings", notify: [{ to: id, subject: "A warning from Matchline", body: reason }] }));
}

export function decideStudentDoc(id: string, decision: "Approved" | "Rejected", reason: string) {
  if (remote) { void remote.studentDoc(id, decision === "Approved", reason); return; }
  set((s) => {
    const d = s.studentDocs.find((x) => x.id === id)!;
    let next = { ...s, studentDocs: upd(s.studentDocs, id, { status: decision, decision: reason }) };
    next = { ...next, students: next.students.map((u) => u.id === d.studentId ? { ...u, verification: decision === "Approved" ? "Verified student" as const : "Not verified" as const } : u) };
    return act(next, { action: decision === "Approved" ? "Approved student document" : "Rejected student document", target: d.name, reason, page: "Verification", link: "/admin/verification?tab=Student+documents",
      notify: [{ to: d.studentId, subject: decision === "Approved" ? "You are a verified student" : "We could not verify your document", body: reason }] });
  });
}
export function closeLate(id: string, reason: string) {
  if (remote) { void remote.remind(id, reason); return; }
  set((s) => { const l = s.late.find((x) => x.id === id)!;
    return act({ ...s, late: upd(s.late, id, { status: "Closed" as const }) }, { action: `Reminded about a late ${l.kind.toLowerCase()}`, target: l.company, reason, page: "Dashboard", link: `/admin/companies/${l.companyId}`,
      notify: [{ to: l.companyId, subject: `Late ${l.kind.toLowerCase()}: ${l.student}`, body: reason }] }); });
}

/** End-of-training review from the company (feeds the company's track record and accuracy). */
export function submitTrainingReview(companyId: string, student: string, studentId: string, role: string, completion: TrainingRecord["completion"], performance: number, wouldHire: TrainingRecord["wouldHire"], onTime: boolean) {
  set((s) => ({ ...s, trainings: [{ id: uid("t"), companyId, student, studentId, role, ended: MOCK_TODAY, completion, performance, wouldHire, reviewedOnTime: onTime }, ...s.trainings],
    late: s.late.map((l) => (l.companyId === companyId && l.student === student && l.kind === "Training review" ? { ...l, status: "Closed" as const } : l)) }));
}
/** The linked company confirms or denies a student's status request (O1). */
export function companyReplyStatus(id: string, reply: "Confirmed" | "Denied") {
  set((s) => ({ ...s, statusRequests: upd(s.statusRequests, id, { companyReply: reply }) }));
}
/** A company asks the admin to review a student's review of it (Reports → Feedback disputes). */
export function reportFeedbackToAdmin(companyId: string, company: string, author: string, authorId: string, quote: string, reason: string) {
  set((s) => ({ ...s, reports: [{ id: uid("r"), kind: "Feedback disputes" as const, sub: "Report to Admin", from: company, fromId: companyId, against: author, againstId: authorId, at: stamp(), text: reason, quote, status: "Open" as const }, ...s.reports] }));
}
/** A company pulls an offer the student already accepted: always goes to the admin. */
export function reportOfferWithdrawn(companyId: string, company: string, student: string, studentId: string, role: string, reason: string) {
  set((s) => ({ ...s, reports: [{ id: uid("r"), kind: "Company reports" as const, sub: "Offer withdrawn", from: "Matchline (automatic)", fromId: "admin", against: company, againstId: companyId, at: stamp(), text: `${company} pulled ${student}'s offer (${role}). Reason given: "${reason}"`, status: "Open" as const }, ...s.reports] }));
  void studentId;
}

/** A company reports a student (Reports → Student reports). */
export function submitStudentReport(companyId: string, company: string, studentId: string, student: string, reason: string) {
  set((s) => ({ ...s, reports: [{ id: uid("r"), kind: "Student reports" as const, sub: "Report student", from: company, fromId: companyId, against: student, againstId: studentId, at: stamp(), text: reason, status: "Open" as const }, ...s.reports] }));
}

/** A company confirmed "Evidence not valid" after an interview (Reports → Evidence). */
export function submitEvidenceReport(companyId: string, company: string, studentId: string, student: string, skill: string, level: number, links: string[], reason: string, interview: string) {
  set((s) => ({ ...s, reports: [{ id: uid("r"), kind: "Evidence" as const, sub: "Evidence not valid", from: company, fromId: companyId, against: student, againstId: studentId, at: stamp(), text: reason, evidence: { skill, level, links, interview, companyReason: reason }, status: "Open" as const }, ...s.reports] }));
}

/** A new company registration lands in Verification → Pending. Returns the duplicate's name if the domain or licence is taken. */
export function submitCompanyRegistration(c: { name: string; industry: string; city: string; size: string; email: string; website: string; licence: boolean; tax: boolean; profile: boolean }): string | null {
  const domain = c.website.replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0].toLowerCase();
  const dup = state.companyUsers.find((u) => u.email.split("@")[1] === domain || u.name.toLowerCase() === c.name.trim().toLowerCase())
    ?? state.companies.find((u) => u.website === domain || u.name.toLowerCase() === c.name.trim().toLowerCase());
  if (dup) return dup.name;
  set((s) => ({ ...s, companies: [{ id: uid("v"), name: c.name.trim(), industry: c.industry, city: c.city, size: c.size, email: c.email, website: domain, submittedAt: stamp(), status: "Pending" as const, docs: { licence: c.licence, tax: c.tax, profile: c.profile } }, ...s.companies],
    logs: [{ id: uid("l"), at: stamp(), actor: c.name, actorKind: "Company" as const, action: "Registered", target: c.name, page: "Verification", link: "/admin/verification", kind: "System" as const }, ...s.logs] }));
  return null;
}

/** A student's review of a company after an interview (Feedback moderation). Anonymous reviews keep the author for admins only. */
export function submitCompanyReview(authorId: string, author: string, companyId: string, company: string, rating: number, text: string, interviewDate: string, anonymous: boolean) {
  set((s) => ({ ...s, feedback: [{ id: uid("fb"), author: anonymous ? `${author} (anonymous to the company)` : author, authorKind: "Student" as const, authorId, subject: company, subjectId: companyId, rating, text,
    flags: rating === 1 && !text.trim() ? ["1 of 5 with no comment"] : [], status: (rating === 1 && !text.trim() ? "Flagged" : "Pending") as FeedbackItem["status"], at: stamp(), relation: `Had an interview on ${interviewDate}`, authorWritten: 1, authorRejected: 0 }, ...s.feedback] }));
}

/** Delete-account request from Settings (Users → Account requests). */
export function submitDeleteRequest(userId: string, kind: "Student" | "Company", name: string, reason: string) {
  set((s) => ({ ...s, accountRequests: [{ id: uid("ar"), userId, kind, name, reason, at: stamp(), status: "Pending" as const }, ...s.accountRequests] }));
}
/** Name fix after verification (Requests → Status changes, shown as "Name fix"). */
export function submitNameFix(studentId: string, current: string, requested: string, reason: string) {
  set((s) => ({ ...s, statusRequests: [{ id: uid("sr"), studentId, student: current, current: `Name: ${current}`, requested: `Name: ${requested}`, company: "No company", companyId: "", role: "Name fix", reason, at: stamp(), companyReply: "Confirmed" as const, status: "Pending" as const }, ...s.statusRequests] }));
}

/** A student asks the admin to review a company's rating (Credibility → Review requests). */
export function submitReviewRequest(studentId: string, student: string, company: string, skill: string, from: number, to: number, note: string) {
  set((s) => ({ ...s, flags: [{ id: uid("f"), target: "Review requests" as const, name: student, who: `Rating from ${company}`, subjectId: studentId, signal: "Review request" as const,
    detail: `Asks to review ${skill} ${from} → ${to} from ${company}`, strikes: "—", at: stamp(), skills: [{ name: skill, self: from, verified: to, by: 1 }],
    timeline: [{ at: "Today", text: `${company} lowered ${skill} ${from} → ${to} after interview`, down: true }], status: "Open" as const, studentNote: note }, ...s.flags],
    logs: [{ id: uid("l"), at: stamp(), actor: student, actorKind: "Student" as const, action: `Asked for a rating review (${skill})`, target: company, page: "Credibility", link: "/admin/credibility?tab=Review+requests", kind: "System" as const }, ...s.logs] }));
}
/** A student asks to unlock a skill locked by strikes (Requests → Skill unlocks). */
export function submitUnlockRequest(studentId: string, student: string, skill: string, lockedAt: number, self: number, newEvidence: string[]) {
  set((s) => ({ ...s, unlocks: [{ id: uid("ul"), studentId, student, skill, lockedAt, self, at: stamp(), history: [], newEvidence, status: "Pending" as const }, ...s.unlocks] }));
}

// Requests
const COMPANY_ID: Record<string, string> = { "Stellar Cloud": "c1", DataPulse: "c2", TechNova: "c3", BrightLabs: "c4" };
const plainStatus = (x: string) => x.startsWith("Active") ? "Active" : x;
/** The student's "Request change" from Settings; also sent to the linked company (O1). */
export function submitStatusRequest(r: StudentStatusRequest) {
  set((s) => {
    const companyId = COMPANY_ID[r.relatedCompany] ?? "";
    const req: StatusRequest = { id: r.id, studentId: r.studentId, student: r.studentName, current: plainStatus(r.currentStatus), requested: plainStatus(r.requestedStatus),
      company: r.relatedCompany === "—" ? "No company" : r.relatedCompany, companyId, role: r.relatedOpportunity, reason: `${r.reason} ${r.explanation}`.trim(), at: stamp(), companyReply: "Waiting", status: "Pending" };
    if (companyId) addAdminMessage({ recipientUserId: userIdFor(companyId), senderAdminId: "admin-system", senderLabel: "Matchline admin", subject: `Please confirm: ${r.studentName}'s status`, body: `${r.studentName} asks to change ${req.current} → ${req.requested}. Reply from Pipeline or here so the admin can decide.` });
    return { ...s, statusRequests: [req, ...s.statusRequests], logs: [{ id: uid("l"), at: stamp(), actor: r.studentName, actorKind: "Student" as const, action: `Asked for status ${req.current} → ${req.requested}`, target: r.studentName, page: "Requests", link: `/admin/requests?r=${r.id}`, kind: "System" as const }, ...s.logs] };
  });
}

export function decideStatus(id: string, decision: "Approved" | "Rejected", reason: string) {
  if (remote) { void remote.request(id, decision === "Approved", reason); return; }
  set((s) => {
    const r = s.statusRequests.find((x) => x.id === id)!;
    let next = { ...s, statusRequests: upd(s.statusRequests, id, { status: decision, decision: reason }) };
    updateRequest(id, { requestStatus: decision, reviewedBy: actorName(), reviewedAt: new Date().toISOString(), decisionMessage: reason });
    if (decision === "Approved") next = { ...next, students: next.students.map((u) => u.id === r.studentId ? { ...u, status: (r.requested === "In training" ? "In training" : "Active") as StudentUser["status"], history: [...u.history, { at: MOCK_TODAY, text: `Status ${r.current} → ${r.requested} (admin)` }] } : u) };
    return act(next, { action: `${decision} status change ${r.current} → ${r.requested}`, target: r.student, reason, page: "Requests", link: "/admin/requests",
      notify: [{ to: r.studentId, subject: `Status request ${decision.toLowerCase()}`, body: reason }, { to: r.companyId, subject: `Status of ${r.student} ${decision === "Approved" ? "changed" : "unchanged"}`, body: `${r.current} → ${r.requested}. ${reason}` }] });
  });
}
export function setStatusManually(studentId: string, status: StudentUser["status"], reason: string) {
  set((s) => {
    const u = s.students.find((x) => x.id === studentId)!;
    const next = { ...s, students: upd(s.students, studentId, { status, history: [...u.history, { at: MOCK_TODAY, text: `Status ${u.status} → ${status} (admin)` }] }) };
    return act(next, { action: `Changed status ${u.status} → ${status}`, target: u.name, reason, page: "Requests", link: `/admin/users?u=${studentId}`, notify: [{ to: studentId, subject: "Your status changed", body: `${u.status} → ${status}. ${reason}` }] });
  });
}
export function decideUnlock(id: string, decision: "Unlocked" | "Kept locked", reason: string) {
  if (remote) { void remote.unlock(id, decision === "Unlocked" ? "unlock" : "keep", reason); return; }
  set((s) => {
    const r = s.unlocks.find((x) => x.id === id)!;
    let next = { ...s, unlocks: upd(s.unlocks, id, { status: decision, decision: reason }) };
    if (decision === "Unlocked") next = { ...next, flags: next.flags.map((f) => f.subjectId === r.studentId && f.signal === "Locked" ? { ...f, status: "Closed" as const, decision: "Unlocked" } : f) };
    return act(next, { action: decision === "Unlocked" ? `Unlocked ${r.skill}` : `Kept ${r.skill} locked`, target: r.student, reason, page: "Requests", link: "/admin/requests?tab=unlocks",
      notify: [{ to: r.studentId, subject: decision === "Unlocked" ? `${r.skill} is unlocked` : `${r.skill} stays locked`, body: reason }] });
  });
}

// Reports
export function decideReport(id: string, decision: string, reason: string) {
  if (remote) { void remote.report(id, ["Keep", "Dismiss"].includes(decision) ? "no_action" : "action_taken", `${decision}: ${reason}`, decision === "Hide"); return; }
  set((s) => {
    const r = s.reports.find((x) => x.id === id)!;
    let next = { ...s, reports: upd(s.reports, id, { status: "Closed" as const, decision, reason }) };
    if (decision === "Suspend") next = { ...next, students: next.students.map((u) => u.id === r.againstId ? { ...u, status: "Suspended" as const } : u), companyUsers: next.companyUsers.map((u) => u.id === r.againstId ? { ...u, status: "Suspended" as const } : u) };
    return act(next, { action: `${r.sub}: ${decision}`, target: `${r.against}${r.evidence ? ` · ${r.evidence.skill}` : ""}`, reason, page: "Reports", link: `/admin/reports?tab=${encodeURIComponent(r.kind)}`,
      notify: [{ to: r.fromId, subject: `Your ${r.sub.toLowerCase()}: ${decision}`, body: reason }, { to: r.againstId, subject: `A report about you was reviewed: ${decision}`, body: reason }] });
  });
}

// Credibility
export function decideFlag(id: string, decision: string, reason: string) {
  if (remote) { void remote.flag(id, decision, reason); return; }
  set((s) => {
    const f = s.flags.find((x) => x.id === id)!;
    let next = { ...s, flags: upd(s.flags, id, { status: "Closed" as const, decision }) };
    if (decision === "Send to Reports") next = { ...next, reports: [{ id: uid("r"), kind: f.target === "Companies" ? "Company reports" : "Student reports", sub: "From Credibility", from: "Matchline admin", fromId: "admin", against: f.name, againstId: f.subjectId, at: stamp(), text: `${f.signal}: ${f.detail}. ${reason}`, status: "Open" }, ...next.reports] };
    return act(next, { action: `${f.signal}: ${decision}`, target: f.name, reason, page: "Credibility", link: "/admin/credibility", kind: decision === "Warn" ? "Warnings" : "Admin actions",
      notify: decision === "No action" ? [] : [{ to: f.subjectId, subject: decision === "Reset rating" ? "Your rating was reset" : decision === "Keep rating" ? "Your review request was answered" : `Matchline: ${decision}`, body: reason }] });
  });
}

// Feedback
export function decideFeedback(id: string, decision: "Published" | "Hidden", reason: string, editedText?: string) {
  if (remote) { void remote.review(id, decision === "Hidden" ? "hide" : "publish", reason); return; }
  set((s) => {
    const f = s.feedback.find((x) => x.id === id)!;
    const edited = editedText !== undefined && editedText !== f.text;
    const next = { ...s, feedback: upd(s.feedback, id, { status: decision, decision: reason, text: edited ? editedText! : f.text, edited: edited || f.edited }) };
    return act(next, { action: decision === "Hidden" ? "Rejected feedback" : edited ? "Published with edits" : "Published feedback", target: `${f.author} → ${f.subject}`, reason, page: "Feedback", link: "/admin/feedback-moderation",
      notify: [{ to: f.authorId, subject: decision === "Hidden" ? "Your feedback was not published" : edited ? "Your feedback was published with edits" : "Your feedback is published", body: reason }] });
  });
}

// Skills & interests
export function saveSkill(sk: Omit<TechSkill, "id" | "students" | "roles"> & { id?: string }) {
  set((s) => {
    const exists = sk.id && s.skills.some((x) => x.id === sk.id);
    const skills = exists ? upd(s.skills, sk.id!, sk) : [...s.skills, { ...sk, id: uid("k"), students: 0, roles: 0 }];
    return act({ ...s, skills }, { action: exists ? "Edited skill" : "Added skill", target: sk.name, page: "Skills & Interests", link: "/admin/skills" });
  });
}
export function mergeSkills(fromId: string, intoId: string) {
  set((s) => {
    const a = s.skills.find((x) => x.id === fromId)!, b = s.skills.find((x) => x.id === intoId)!;
    const skills = s.skills.filter((x) => x.id !== fromId).map((x) => x.id === intoId ? { ...x, aliases: [...new Set([...x.aliases, a.name, ...a.aliases])], students: x.students + a.students, roles: x.roles + a.roles } : x);
    return act({ ...s, skills }, { action: `Merged ${a.name} into ${b.name}`, target: b.name, page: "Skills & Interests", link: "/admin/skills" });
  });
}
export function saveInterest(it: Omit<Interest, "id" | "students"> & { id?: string }) {
  set((s) => {
    const exists = it.id && s.interests.some((x) => x.id === it.id);
    const interests = exists ? upd(s.interests, it.id!, it) : [...s.interests, { ...it, id: uid("i"), students: 0 }];
    return act({ ...s, interests }, { action: exists ? "Edited interest" : "Added interest", target: it.name, page: "Skills & Interests", link: "/admin/skills?tab=interests" });
  });
}
export function decideSuggestion(id: string, decision: "Added" | "Mapped" | "Dismissed", mapTo?: string, category = "Other") {
  set((s) => {
    const g = s.suggestions.find((x) => x.id === id)!;
    let next = { ...s, suggestions: upd(s.suggestions, id, { status: decision, mappedTo: mapTo }) };
    if (decision === "Added") next = g.kind === "Skill"
      ? { ...next, skills: [...next.skills, { id: uid("k"), name: g.text, category, aliases: [], students: g.count, roles: 0 }] }
      : { ...next, interests: [...next.interests, { id: uid("i"), name: g.text, category, aliases: [], skills: [], students: g.count }] };
    if (decision === "Mapped" && mapTo) next = g.kind === "Skill"
      ? { ...next, skills: next.skills.map((x) => x.name === mapTo ? { ...x, aliases: [...x.aliases, g.text] } : x) }
      : { ...next, interests: next.interests.map((x) => x.name === mapTo ? { ...x, aliases: [...x.aliases, g.text] } : x) };
    return act(next, { action: decision === "Mapped" ? `Mapped "${g.text}" to ${mapTo}` : `${decision} suggestion "${g.text}"`, target: g.text, page: "Skills & Interests", link: "/admin/skills?tab=suggestions" });
  });
}

/** Close a suggestion after the admin added or mapped it in the taxonomy (or dismissed it). */
export function markSuggestion(id: string, status: Suggestion["status"], mappedTo?: string) {
  set((s) => {
    const g = s.suggestions.find((x) => x.id === id)!;
    return act({ ...s, suggestions: upd(s.suggestions, id, { status, mappedTo }) }, { action: status === "Mapped" ? `Mapped "${g.text}" to ${mappedTo}` : `${status} suggestion "${g.text}"`, target: g.text, page: "Skills & Interests", link: "/admin/skills?tab=suggestions" });
  });
}

// Rules
export function updateRule(id: string, patch: Partial<Pick<Rule, "on" | "value">>) {
  if (remote) {
    const rules = upd(state.rules, id, patch);
    loadAdminFromApi({ rules });
    void remote.rules(Object.fromEntries(rules.map((r) => [r.id, { on: r.on, value: r.value }])), `${rules.find((r) => r.id === id)!.name}: ${patch.on !== undefined ? (patch.on ? "on" : "off") : patch.value}`);
    return;
  }
  set((s) => {
    const r = s.rules.find((x) => x.id === id)!;
    const what = patch.on !== undefined ? (patch.on ? "Turned on rule" : "Turned off rule") : `Changed rule ${r.value} → ${patch.value}`;
    return act({ ...s, rules: upd(s.rules, id, patch) }, { action: what, target: r.name, page: "Rules", link: "/admin/rules" });
  });
}

// Assessment
export function remindStuck(names: string[]) {
  set((s) => act(s, { action: `Sent assessment reminder to ${names.length}`, target: names.join(", "), page: "Algorithm", link: "/admin/algorithm?tab=assessment" }));
}

// Settings
export function setDomains(domains: string[], change: string) {
  set((s) => act({ ...s, domains }, { action: change, target: "University email domains", page: "Settings", link: "/admin/settings" }));
}

// ---------- derived ----------
export function openCounts(s: State) {
  const pendingCompanies = s.companies.filter((c) => c.status === "Pending");
  return {
    companies: pendingCompanies.length,
    feedback: s.feedback.filter((f) => f.status === "Flagged" || f.status === "Pending").length,
    requests: s.statusRequests.filter((r) => r.status === "Pending").length + s.unlocks.filter((u) => u.status === "Pending").length + (s.uniRequests ?? []).filter((u) => u.status === "Pending").length,
    credibility: s.flags.filter((f) => f.status === "Open" && !INFO_ONLY.includes(f.signal)).length,
    accounts: s.accountRequests.filter((a) => a.status === "Pending").length,
    reports: s.reports.filter((r) => r.status === "Open").length,
    students: s.studentDocs.filter((d) => d.status === "Pending").length,
    late: s.late.filter((l) => l.status === "Open").length,
  };
}

export type QueueKind = "Companies" | "Students" | "Feedback" | "Requests" | "Credibility" | "Accounts" | "Reports" | "Late";
export interface QueueItem { id: string; kind: QueueKind; title: string; detail: string; at: string; to: string }
export function workQueue(s: State): QueueItem[] {
  const q: QueueItem[] = [
    ...s.companies.filter((c) => c.status === "Pending").map((c) => ({ id: c.id, kind: "Companies" as const, title: c.name, detail: c.answeredAt ? "Answered your request for more info" : `New company · ${riskOf(c).level} risk`, at: c.answeredAt ?? c.submittedAt, to: `/admin/verification?c=${c.id}` })),
    ...s.feedback.filter((f) => f.status === "Flagged" || f.status === "Pending").map((f) => ({ id: f.id, kind: "Feedback" as const, title: `${f.author} → ${f.subject}`, detail: f.flags.length ? f.flags.join(", ") : "Waiting for review", at: f.at, to: `/admin/feedback-moderation?f=${f.id}` })),
    ...s.statusRequests.filter((r) => r.status === "Pending").map((r) => ({ id: r.id, kind: "Requests" as const, title: r.student, detail: `Status ${r.current} → ${r.requested} · company ${r.companyReply.toLowerCase()}`, at: r.at, to: `/admin/requests?r=${r.id}` })),
    ...s.unlocks.filter((u) => u.status === "Pending").map((u) => ({ id: u.id, kind: "Requests" as const, title: u.student, detail: `Asks to unlock ${u.skill}`, at: u.at, to: `/admin/requests?tab=unlocks&r=${u.id}` })),
    ...(s.uniRequests ?? []).filter((u) => u.status === "Pending").map((u) => ({ id: u.id, kind: "Requests" as const, title: u.name, detail: `A student asks to add this university (@${u.domain})`, at: u.at, to: `/admin/queue/requests?tab=universities&r=${u.id}` })),
    ...s.flags.filter((f) => f.status === "Open" && !INFO_ONLY.includes(f.signal)).map((f) => ({ id: f.id, kind: "Credibility" as const, title: f.name, detail: `${f.signal} · ${f.detail}`, at: f.at, to: `/admin/credibility?f=${f.id}` })),
    ...s.accountRequests.filter((a) => a.status === "Pending").map((a) => ({ id: a.id, kind: "Accounts" as const, title: a.name, detail: `${a.kind} asks to delete the account`, at: a.at, to: `/admin/queue/requests?tab=account&r=${a.id}` })),
    ...s.studentDocs.filter((d) => d.status === "Pending").map((d) => ({ id: d.id, kind: "Students" as const, title: d.name, detail: `${d.document} · ${d.reason}`, at: d.at, to: `/admin/verification?tab=Student+documents&d=${d.id}` })),
    ...s.late.filter((l) => l.status === "Open").map((l) => ({ id: l.id, kind: "Late" as const, title: `${l.company} → ${l.student}`, detail: `${l.kind} is late`, at: l.due, to: `/admin/companies/${l.companyId}?tab=${l.kind === "Training review" ? "training" : "ratings"}` })),
    ...s.reports.filter((r) => r.status === "Open").map((r) => ({ id: r.id, kind: "Reports" as const, title: `${r.from} → ${r.against}`, detail: r.sub, at: r.at, to: `/admin/reports?tab=${encodeURIComponent(r.kind)}&r=${r.id}` })),
  ];
  return q.sort((a, b) => a.at.localeCompare(b.at));
}

export const ASSESSMENT = {
  started: 1240, finished: 1012, avgMinutes: 26,
  dropOff: [{ q: 12, left: 41 }, { q: 20, left: 79 }, { q: 33, left: 52 }, { q: 45, left: 31 }, { q: 52, left: 25 }],
  stuck: [{ id: "s5", name: "Yazan Khalil", startedAt: "2026-05-06", at: 22 }, { id: "s8", name: "Rania Ziad", startedAt: "2026-05-09", at: 9 }, { id: "x1", name: "Khaled Amin", startedAt: "2026-05-02", at: 37 }, { id: "x2", name: "Dana Fares", startedAt: "2026-05-08", at: 18 }],
};

/** API mode: log a verification call. */
export const logCall = (id: string, outcome: "done" | "no_answer" | "call_back", notes: string, callBackAt?: string) => remote?.call(id, outcome, notes, callBackAt);
