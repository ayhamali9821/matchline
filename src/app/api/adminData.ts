import { toast } from "sonner";
import { api, apiEnabled } from "./client";
import { getAdmin, loadAdminFromApi, setAdminRemote, type AccountRequest, type AdminUser, type CompanyApp, type CompanyUser, type FeedbackItem, type Flag, type InterviewRating, type LateItem, type LogLine, type Note, type Report, type StatusRequest, type StudentDoc, type UniRequest, type StudentUser, type TrainingRecord, type UnlockRequest } from "../data/admin";

// API mode for the admin queues (admin phase 1): one read fills the store the pages already use.
type Q = {
  companies: (Omit<CompanyApp, "docs" | "submittedAt" | "answeredAt" | "calls"> & { submittedAt: string; answeredAt: string | null; calls: { id: string; outcome: string; notes: string; callBackAt: string | null; createdAt: string }[]; reason: string | null; answer: string | null })[];
  studentDocs: { id: string; studentId: string; name: string; university: string; document: string; studentNumber: string | null; at: string; reason: string; source: StudentDoc["source"]; status: StudentDoc["status"]; documentUrl: string | null }[];
  requests: { id: string; userId: string; kind: "delete" | "name_fix" | "status"; name: string; role: "Student" | "Company"; payload: { to?: string; status?: string; from?: string }; reason: string; at: string; status: "Pending" | "Approved" | "Rejected"; decision: string | null }[];
  reports: { id: string; kind: "review" | "company" | "student"; category: string; from: string; fromId: string; against: string; againstId: string; at: string; text: string; quote: string | null; status: "Open" | "Closed"; decision: string | null; reason: string | null }[];
  reviews: { id: string; author: string; authorId: string; subject: string; subjectId: string; rating: number; text: string; status: "Published" | "Hidden"; hiddenReason: string | null; at: string; basedOn: string; edited: boolean }[];
  late: { id: string; kind: LateItem["kind"]; companyId: string; company: string; student: string; due: string }[];
};
const local = (iso: string) => iso.slice(0, 16);
const STATUS: Record<string, string> = { looking: "Looking", in_training: "In training", not_looking: "Not looking" };
const CATEGORY: Record<string, string> = { harassment: "Harassment", threat: "Threat", discrimination: "Discrimination", fraud: "Fraud", forged_document: "Forged document" };
const TEAM = "Hidden by the Matchline team";

export async function hydrateAdmin() {
  const [q, dash, logs] = await Promise.all([
    api<Q>("/admin/queues"),
    api<{ platform: NonNullable<Parameters<typeof loadAdminFromApi>[1]>; health: NonNullable<NonNullable<Parameters<typeof loadAdminFromApi>[1]>["health"]> }>("/admin/dashboard"),
    api<{ items: { id: string; createdAt: string; actor: string; action: string; target: string; reason: string | null; page: string }[] }>("/admin/logs"),
  ]);
  const companies: CompanyApp[] = q.companies.map((c) => ({ ...c, docs: { licence: true, tax: true, profile: true }, submittedAt: local(c.submittedAt), answeredAt: c.answeredAt ? local(c.answeredAt) : undefined,
    reason: c.reason ?? undefined, answer: c.answer ?? undefined }));
  const studentDocs: StudentDoc[] = q.studentDocs.map((d) => ({ ...d, at: local(d.at), checks: [] }));
  const accountRequests: AccountRequest[] = q.requests.filter((r) => r.kind !== "status").map((r) => ({ id: r.id, userId: r.userId, kind: r.role, name: r.name, reason: r.reason, at: local(r.at),
    status: r.status === "Rejected" ? "Cancelled" : r.status, decision: r.decision ?? undefined, title: r.kind === "delete" ? "Delete account" : `Name change to "${r.payload.to ?? ""}"` }));
  const statusRequests: StatusRequest[] = q.requests.filter((r) => r.kind === "status").map((r) => ({ id: r.id, studentId: r.userId, student: r.name, current: STATUS[r.payload.from ?? ""] ?? "In training", requested: STATUS[r.payload.status ?? ""] ?? r.payload.status ?? "",
    company: "", companyId: "", role: "", reason: r.reason, at: local(r.at), companyReply: "Waiting", status: r.status, decision: r.decision ?? undefined }));
  const reports: Report[] = q.reports.map((r) => ({ id: r.id, kind: r.kind === "review" ? "Feedback disputes" : r.kind === "company" ? "Company reports" : "Student reports", sub: CATEGORY[r.category] ?? r.category,
    from: r.from, fromId: r.fromId, against: r.against, againstId: r.againstId, at: local(r.at), text: r.text, quote: r.quote ?? undefined, status: r.status, decision: r.decision ? (r.reason?.split(":")[0] ?? r.decision) : undefined, reason: r.reason ?? undefined }));
  const feedback: FeedbackItem[] = q.reviews.map((r) => ({ id: r.id, author: r.author, authorKind: "Student", authorId: r.authorId, subject: r.subject, subjectId: r.subjectId, rating: r.rating, text: r.text,
    flags: r.status === "Hidden" && r.hiddenReason && !r.hiddenReason.startsWith(TEAM) ? [r.hiddenReason] : [],
    status: r.status === "Published" ? "Published" : r.hiddenReason?.startsWith(TEAM) ? "Hidden" : "Flagged", at: local(r.at), relation: r.basedOn === "training" ? "After a training" : "After an interview",
    authorWritten: 0, authorRejected: 0, edited: r.edited, decision: r.hiddenReason?.startsWith(TEAM) ? r.hiddenReason.slice(TEAM.length + 2) : undefined }));
  const late: LateItem[] = q.late.map((l) => ({ ...l, due: l.due.slice(0, 10), status: "Open" }));
  const logLines: LogLine[] = logs.items.map((l) => ({ id: String(l.id), at: local(l.createdAt), actor: l.actor, actorKind: l.actor === "Automatic" ? "System" : "Admin", action: l.action, target: l.target, reason: l.reason ?? undefined, page: l.page, kind: l.actor === "Automatic" ? "System" : "Admin actions" }));
  // Phase 2: people, every company's track record, credibility signals and locked skills.
  const [people, cred, uniReqs] = await Promise.all([
    api<{ students: StudentUser[]; companies: CompanyUser[]; admins: AdminUser[]; notes: Note[] }>("/admin/people"),
    api<{ flags: Flag[]; unlocks: UnlockRequest[] }>("/admin/credibility"),
    api<{ id: string; name: string; domain: string; email: string; createdAt: string }[]>("/admin/university-requests").catch(() => []),
  ]);
  const uniRequests: UniRequest[] = uniReqs.map((r) => ({ id: r.id, name: r.name, domain: r.domain, email: r.email, at: local(r.createdAt), status: "Pending" }));
  const records = await Promise.all(people.companies.map((c) => api<{ ratings: InterviewRating[]; trainings: TrainingRecord[] }>(`/admin/companies/${c.id}`).catch(() => ({ ratings: [], trainings: [] }))));
  loadAdminFromApi({ companies, studentDocs, accountRequests, statusRequests, reports, feedback, late, logs: logLines,
    students: people.students, companyUsers: people.companies, admins: people.admins, notes: people.notes,
    ratings: records.flatMap((r) => r.ratings), trainings: records.flatMap((r) => r.trainings), flags: cred.flags, unlocks: cred.unlocks, uniRequests }, { ...dash.platform, health: dash.health });
}
const kindOf = (id: string) => (getAdmin().companyUsers.some((c) => c.id === id) ? "company" : "student");

const after = (p: Promise<unknown>, ok: string) => p.then(() => hydrateAdmin()).then(() => ok && toast.success(ok)).catch((e: Error) => toast.error(e.message));

// Only with the API on: in demo mode the admin store decides locally.
if (apiEnabled) setAdminRemote({
  uniAdd: (id, body) => after(api(`/admin/university-requests/${id}/add`, { method: "POST", body }).then(() => import("./platformData").then((m) => m.loadTaxonomy())), "University added. The students were emailed."),
  uniDecline: (id, reason) => after(api(`/admin/university-requests/${id}/reject`, { method: "POST", body: { reason } }), "Request declined. The student was emailed."),
  company: (id, decision, reason) => after(api(`/admin/verification/${id}/decision`, { method: "POST", body: { decision, reason } }), decision === "approve" ? "Company verified." : decision === "reject" ? "Company rejected." : "Request sent to the company."),
  call: (id, outcome, notes, callBackAt) => after(api(`/admin/verification/${id}/calls`, { method: "POST", body: { outcome, notes, callBackAt } }), "Call logged."),
  studentDoc: (id, approve, reason) => after(api(`/admin/student-verification/${id}`, { method: "POST", body: { approve, reason } }), approve ? "Student verified." : "Document rejected."),
  request: (id, approve, reason) => after(api(`/admin/requests/${id}`, { method: "POST", body: { approve, reason } }), approve ? "Request approved." : "Request declined."),
  report: (id, decision, reason, hideReview) => after(api(`/admin/reports/${id}/decision`, { method: "POST", body: { decision, reason, hideReview } }), "Report closed."),
  review: (id, action, reason) => after(api(`/admin/reviews/${id}`, { method: "POST", body: { action, reason } }), action === "hide" ? "Review hidden." : "Review published."),
  suspend: (id, kind, length, reason) => after(api(`/admin/people/${kind === "Company" ? "company" : "student"}/${id}/suspend`, { method: "POST", body: { length, reason } }), "Account suspended."),
  reactivate: (id, kind, reason) => after(api(`/admin/people/${kind === "Company" ? "company" : "student"}/${id}/reactivate`, { method: "POST", body: { reason } }), "Account active again."),
  person: (id, action, body) => after(api(`/admin/people/${kindOf(id)}/${id}/${action}`, { method: "POST", body: body ?? {} }), action === "reset-password" ? "Reset link sent." : action === "warn" ? "Warning sent." : "Note saved."),
  weight: (id, weight, difficulty, reason) => after(api(`/admin/companies/${id}/weight`, { method: "POST", body: { weight, difficulty, reason } }), "Saved."),
  flag: (key, decision, reason) => after(api("/admin/credibility/decide", { method: "POST", body: { key, decision, reason } }), "Decision saved."),
  unlock: (id, action, reason) => { const [student, skill] = id.split(":"); return after(api(`/admin/unlocks/${student}/${skill}`, { method: "POST", body: { action, reason } }), action === "unlock" ? "Skill unlocked." : "The lock stays."); },
  rules: (map, what) => api("/admin/settings/rules", { method: "PUT", body: { value: map, reason: what } }).then(() => undefined).catch((e) => toast.error(e instanceof Error ? e.message : "Couldn't save the rule.")),
  remind: (id, reason) => after(api(`/admin/late/${id}/remind`, { method: "POST", body: { reason } }), "Reminder sent to the company."),
});
