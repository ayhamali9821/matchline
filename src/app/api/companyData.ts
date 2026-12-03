import { toast } from "sonner";
import { api } from "./client";
import { OPPORTUNITIES, type Opportunity, type WorkModel } from "../data/opportunityDetails";
import { getHiring, loadFromApi, setRemote, setRemoteErrorHandler, candidateById, entryById, type Candidate, type Entry, type InterviewStatus, type Stage } from "../data/hiring";

// API mode for the company: fill the hiring store and the role list from the backend, and send
// each hiring action to the backend, then reload.

export type ApiRole = { id: string; status: string; publishedAt: string | null; company: { id: string; name: string }; title: string; summary: string; description: string; mode: string; city: string; start: string; weeks: number; hours: number; paid: string; deadline: string; seats: number; interests: string[]; skills: { id: string; min: number; required: boolean; share: number }[]; soft: { skill: string; share: number; target?: string }[]; tracks: string[]; who: string; amount: string; jobChance: string; technical: number; threshold: number; supervisor: string; phases: string; learn: string };
type ApiStudent = { id: string; name: string; university: string | null; major: string | null; gradYear: number | null; available: boolean; verified: boolean; type: string; skills: { id: string; name: string; level: number; verified: boolean }[]; soft: { name: string; score: number }[]; interests: string[] };
const toCandidate = (s: ApiStudent): Candidate => ({ id: s.id, name: s.name, university: s.university ?? "", major: s.major ?? "", year: s.gradYear ?? 0, available: s.available,
  skills: s.skills.map((k) => ({ id: k.id, name: k.name, level: k.level })), traits: s.soft.map((k) => ({ name: k.name, level: Math.round(k.score / 2) })), interests: s.interests,
  real: { type: s.type, verified: s.verified, verifiedSkills: Object.fromEntries(s.skills.filter((k) => k.verified).map((k) => [k.name, 1])), soft: Object.fromEntries(s.soft.map((k) => [k.name, Math.round(k.score * 10)])) } });
type ApiRow = {
  id: string; opportunityId: string; stage: string; match: number; appliedAt: string; updatedAt: string; rejectReason: string | null;
  student: ApiStudent;
  interview: { id: string; at: string; durationMin: number; mode: string; link: string | null; place: string | null; status: string; cancelReason: string | null; requestNote?: string | null; messages: { from: "student" | "company"; by: string; text: string; at: string }[] } | null;
  decision: { decision: string; feedback: string; at: string } | null;
  placement: { status: string; endedAt: string | null } | null;
  trainingReviewed: boolean;
};

const STAGE: Record<string, Stage> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", matched: "Matched", in_training: "In Training", completed: "In Training", ended_early: "In Training" };
/** "2026-12-06T10:00:00.000Z" → local "2026-12-06T12:00", the format the pages use. */
const local = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
const day = (iso: string) => local(iso).slice(0, 10);

/** The company's roles as the backend returns them (full drafts, for the list and the edit form). */
export let companyRoles: ApiRole[] = [];
let interviewIds = new Map<string, string>(); // application id → latest interview id

export async function hydrateCompany() {
  const [roles, { company, applications: rows }, talent] = await Promise.all([api<ApiRole[]>("/company/opportunities"), api<{ company: { id: string; name: string }; applications: ApiRow[] }>("/company/pipeline"),
    api<(ApiStudent & { scores: Record<string, number> })[]>("/company/talent").catch(() => [])]);
  profile = await api<CompanyProfile>("/company/me").catch(() => profile);
  setRemote(remote, company);
  companyRoles = roles;

  // Roles: shape them like the student-side list so roleTitle and the dashboards work.
  const mapped = roles.map((o) => {
    const workModel: WorkModel = o.mode === "Online" ? "Remote" : o.mode === "Hybrid" ? "Hybrid" : "On site";
    return { id: o.id, companyId: o.company.id, companyName: o.company.name, title: o.title, type: "Internship", location: workModel === "Remote" ? "Remote" : `${workModel} (${o.city})`, matchScore: 0,
      matchDetails: { strong: o.skills.filter((k) => k.required).map((k) => k.id), missing: o.skills.filter((k) => !k.required).map((k) => k.id), explanation: "" },
      status: o.status === "published" ? "Published" : o.status === "closed" ? "Closed" : "Draft", applicantsCount: rows.filter((r) => r.opportunityId === o.id).length, postedAt: (o.publishedAt ?? "").slice(0, 10),
      city: o.city, workModel, field: "Engineering", deadline: o.deadline, seats: o.seats, durationWeeks: o.weeks, description: o.description || o.summary, paid: o.paid === "paid", startDate: o.start,
      hours: o.hours >= 30 ? "Full-time" : "Part-time", companyVerified: true, interests: o.interests } as unknown as Opportunity;
  });
  const ids = new Set(mapped.map((o) => o.id));
  OPPORTUNITIES.splice(0, OPPORTUNITIES.length, ...OPPORTUNITIES.filter((o) => !ids.has(o.id)), ...mapped);

  // Applicants: one candidate per student, one entry per application.
  const people = new Map<string, Candidate>();
  interviewIds = new Map();
  const entries: Entry[] = rows.map((r) => {
    const s = r.student;
    if (!people.has(s.id)) people.set(s.id, toCandidate(s));
    const iv = r.interview;
    if (iv) interviewIds.set(r.id, iv.id);
    const status: InterviewStatus = iv?.status === "done" ? "completed" : iv?.status === "cancelled" ? "cancelled" : iv?.requestNote ? "reschedule-requested" : "scheduled";
    const stage: Stage = STAGE[r.stage] ?? "Rejected";
    return {
      id: r.id, candidateId: s.id, opportunityId: r.opportunityId, stage, match: r.match, breakdown: { tech: r.match, behavior: r.match, culture: r.match },
      appliedAt: day(r.appliedAt), updatedAt: day(r.updatedAt),
      interview: iv ? { at: local(iv.at), mode: iv.mode === "online" ? "Online" : "On site", done: iv.status === "done", status, duration: iv.durationMin, link: iv.link ?? undefined, location: iv.place ?? undefined, cancelReason: iv.cancelReason ?? undefined, requestNote: iv.requestNote ?? undefined,
        messages: iv.messages.map((m) => ({ from: m.from, text: m.text, at: local(m.at), by: m.from === "company" ? m.by : undefined, read: true })) } : undefined,
      offer: ["matched", "in_training", "completed", "ended_early"].includes(r.stage) ? { sentAt: day(r.decision?.at ?? r.updatedAt), accepted: r.stage !== "matched" } : undefined,
      trainingEndedAt: r.placement?.endedAt ? day(r.placement.endedAt) : undefined, trainingEnded: r.placement && r.placement.status !== "active" ? r.placement.status as "completed" | "ended_early" : undefined, trainingReviewed: r.trainingReviewed,
      rejection: stage === "Rejected" ? { when: r.decision ? "interview" : "screen", date: day(r.updatedAt) } : undefined,
    } as Entry;
  });
  // Talent search: students who reach a role's threshold, scored by the backend.
  for (const t of talent) if (!people.has(t.id)) people.set(t.id, toCandidate(t));
  loadFromApi(entries, [...people.values()], mapped.map((o) => o.id), Object.fromEntries(talent.map((t) => [t.id, t.scores])), profile?.interviewers ?? []);
}

const reload = () => hydrateCompany();
// The pages already show their own success message; here we only reload, and errors become a toast.
const after = (p: Promise<unknown>, _ok: string) => p.then(reload);
const ivOf = (appId: string) => { const id = interviewIds.get(appId); if (!id) throw new Error("This application has no interview yet."); return id; };

const remote = {
  move: (id: string, stage: "shortlisted" | "rejected", reason?: string) => after(api(`/company/applications/${id}/stage`, { method: "POST", body: { stage, reason } }), stage === "shortlisted" ? "Moved to Shortlisted." : "Marked as not selected."),
  schedule: (id: string, at: string, mode: "Online" | "On site", extra: { duration?: number; link?: string; location?: string; interviewer?: string }) =>
    after(api(`/company/applications/${id}/interview`, { method: "POST", body: { at: new Date(at).toISOString(), durationMin: extra.duration ?? 45, mode: mode === "Online" ? "online" : "on_site", link: extra.link || undefined, place: extra.location || undefined,
      interviewerId: getHiring().interviewers.find((i) => i.name === extra.interviewer)?.id } }), "Interview sent to the student."),
  interviewers: (list: { id?: string; name: string; title: string }[]) => after(api("/company/me/interviewers", { method: "PUT", body: { list } }), ""),
  cancel: (id: string, reason: string) => after(api(`/company/interviews/${ivOf(id)}/cancel`, { method: "POST", body: { reason: reason.length >= 10 ? reason : `${reason} (cancelled by the company)` } }), "Interview cancelled."),
  keep: (id: string) => after(api(`/company/interviews/${ivOf(id)}/keep`, { method: "POST" }), ""),
  done: (id: string) => after(api(`/company/interviews/${ivOf(id)}/done`, { method: "POST" }), "Marked as done. Now record your decision."),
  message: (id: string, text: string) => after(api(`/company/interviews/${ivOf(id)}/messages`, { method: "POST", body: { text } }), "Reply sent."),
  decide: (id: string, d: { decision: "offer" | "not-selected"; feedback: string; skills: { name: string; verdict: "as-described" | "stronger" | "weaker"; gap?: number }[] }) => {
    const app = entryById(id), e = app ? candidateById(app.candidateId) : undefined;
    const skills = d.skills.map((k) => ({ skillId: e?.skills.find((x) => x.name === k.name)?.id ?? k.name, verdict: k.verdict, gap: k.verdict === "as-described" ? undefined : k.gap ?? 1 }));
    return after(api(`/company/applications/${id}/decision`, { method: "POST", body: { decision: d.decision === "offer" ? "offer" : "not_selected", feedback: d.feedback.trim().length >= 20 ? d.feedback : d.decision === "offer" ? `We would like to offer you this role. ${d.feedback}`.trim() : d.feedback, skills } }), d.decision === "offer" ? "Offer sent." : "Decision sent to the student.");
  },
  withdrawOffer: (id: string, reason: string) => after(api(`/company/applications/${id}/stage`, { method: "POST", body: { stage: "rejected", reason } }), ""),
  endTraining: (id: string, completed: boolean) => after(api(`/company/applications/${id}/training/end`, { method: "POST", body: { completed } }), ""),
  invite: (candidateId: string, opportunityId: string) => after(api("/company/invitations", { method: "POST", body: { studentId: candidateId, opportunityId, message: "We think you'd be a good fit for this role. Have a look and apply if it interests you." } }), "Invitation sent."),
};

setRemoteErrorHandler((e) => toast.error(e.message));

export const setRoleStatus = (id: string, status: "published" | "closed") => api(`/company/opportunities/${id}/status`, { method: "PATCH", body: { status } }).then(reload);

// ── Feedback ──
export type CompanyReview = { id: string; rating: number; text: string; basedOn: string; at: string; author: string | null; reply: string | null };
export const loadReviews = () => api<{ rating: number | null; count: number; reviews: CompanyReview[] }>("/company/reviews");
export const replyToReview = (id: string, text: string) => api(`/company/reviews/${id}/reply`, { method: "POST", body: { text } });
export const reportReview = (id: string, category: string, text: string) => api("/reports", { method: "POST", body: { targetType: "review", targetId: id, category, text } });
const COMPLETION = { Completed: "completed", "Left early": "partly", "Stopped by company": "not_completed" } as const;
export const sendTrainingReview = (appId: string, r: { completion: keyof typeof COMPLETION; performance: number; wouldHire: "Yes" | "Maybe" | "No"; feedback: string }) =>
  api<{ onTime: boolean }>(`/company/applications/${appId}/training-review`, { method: "POST", body: { completion: COMPLETION[r.completion], performance: r.performance, wouldHire: r.wouldHire.toLowerCase(), feedback: r.feedback } }).then(async (x) => { await reload(); return x; });
export const REPORT_CATEGORIES: [string, string][] = [["harassment", "Harassment"], ["threat", "Threat"], ["discrimination", "Discrimination"], ["fraud", "Fraud"], ["forged_document", "Forged document"]];

// ── The company's own page ──
export type CompanyProfile = { id: string; name: string; status: string; verified: boolean; sector: string; city: string; country: string; size: string; yearFounded: string; workModel: string; address: string;
  description: string; website: string; contactEmail: string; phone: string; linkedIn: string; tagline: string; specialties: string[]; workEnvironment: string; studentLearning: string;
  logo: string; cover: string; logoKey: string; coverKey: string; interviewers: { id: string; name: string; title: string }[] };
export let profile: CompanyProfile | null = null;
export const loadProfile = async () => (profile = await api<CompanyProfile>("/company/me"));
export const saveProfile = async (d: Partial<CompanyProfile>) => (profile = await api<CompanyProfile>("/company/me", { method: "PUT", body: d }));
/** Upload a logo or cover to file storage; returns the key to save on the profile. */
export async function uploadImage(kind: "logo" | "cover", file: File) {
  const { key, url } = await api<{ key: string; url: string }>("/company/me/image-url", { method: "POST", body: { kind, contentType: file.type, size: file.size } });
  const res = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!res.ok) throw new Error("The upload didn't go through. Try again.");
  return key;
}
