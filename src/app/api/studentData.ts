import { api } from "./client";
import { OPPORTUNITIES, type Opportunity, type WorkModel } from "../data/opportunityDetails";

// API mode: fill the student's opportunity list with real opportunities and real match results,
// so the existing pages render backend data without changing their shape.

type ApiOpp = { id: string; title: string; summary: string; description: string; mode: string; city: string; start: string; weeks: number; hours: number; paid: string; deadline: string; seats: number; publishedAt: string | null; interests: string[]; company: { id: string; name: string } };
type ApiMatch = { opportunityId: string; match: number; explanation: { strengths: string[]; gaps: string[]; improve: { skill: string; to: number; expected: number } | null } };
type ApiApp = { opportunityId: string; stage: string };

export let appliedIds: string[] = [];

export async function hydrateStudentOpportunities() {
  const [opps, matches, apps] = await Promise.all([api<ApiOpp[]>("/opportunities"), api<ApiMatch[]>("/students/me/matches"), api<ApiApp[]>("/students/me/applications")]);
  const byId = new Map(matches.map((m) => [m.opportunityId, m]));
  const mapped: Opportunity[] = opps.map((o) => {
    const m = byId.get(o.id);
    const workModel: WorkModel = o.mode === "Online" ? "Remote" : o.mode === "Hybrid" ? "Hybrid" : "On site";
    const imp = m?.explanation.improve;
    return {
      id: o.id, companyId: o.company.id, companyName: o.company.name, title: o.title, type: "Internship", location: workModel === "Remote" ? "Remote" : `${workModel} (${o.city})`,
      matchScore: m?.match ?? 0,
      matchDetails: { strong: m?.explanation.strengths ?? [], missing: m?.explanation.gaps ?? [],
        explanation: imp ? `Raising ${imp.skill} to level ${imp.to} would make this about a ${imp.expected}% match.` : m ? "You meet everything this role asks for." : "This role is outside your matches; you can still apply." },
      status: "Published", applicantsCount: 0, postedAt: (o.publishedAt ?? "").slice(0, 10),
      city: workModel === "Remote" ? "Remote" : o.city, workModel, field: "Engineering", deadline: o.deadline, seats: o.seats, durationWeeks: o.weeks, description: o.description || o.summary,
      paid: o.paid === "paid", startDate: o.start, hours: o.hours >= 30 ? "Full-time" : "Part-time", companyVerified: true, interests: o.interests,
    } as unknown as Opportunity;
  });
  OPPORTUNITIES.splice(0, OPPORTUNITIES.length, ...mapped.sort((a, b) => b.matchScore - a.matchScore));
  await hydrateActivity();
  appliedIds = apps.filter((a) => !["withdrawn", "removed"].includes(a.stage)).map((a) => a.opportunityId);
}

export const applyTo = (opportunityId: string, note: string) => api("/students/me/applications", { method: "POST", body: { opportunityId, note: note.trim() || undefined } });

// ── My activity: applications in the shape the page already uses ──
export type ActivityApp = { id: string; opportunityId: string; status: "Applied" | "Shortlisted" | "Interview" | "Matched" | "In Training" | "Rejected" | "Withdrawn"; matchScore: number; appliedAt: string; updatedAt: string; interviewDate?: string; interviewId?: string; interviewStatus?: string; nextAction: string; title?: string; companyName?: string; companyId?: string; history: { date: string; action: string; actor: string; note?: string }[] };
type ApiAppFull = { id: string; opportunityId: string; stage: string; matchAtApply: number; appliedAt: string; updatedAt: string; opportunity: { title: string; company: { id?: string; name: string } }; history: { toStage: string; reason: string | null; createdAt: string; changedByUserId: string | null }[]; interviews?: { id: string; at: string; status: string }[] };
const STATUS: Record<string, ActivityApp["status"]> = { applied: "Applied", shortlisted: "Shortlisted", interview: "Interview", matched: "Matched", in_training: "In Training", completed: "In Training", ended_early: "In Training", rejected: "Rejected", removed: "Rejected", withdrawn: "Withdrawn", declined: "Withdrawn" };
const NEXT: Record<string, string> = { applied: "Waiting for the company to review", shortlisted: "Waiting for an interview invite", interview: "Attend the interview", matched: "Accept or decline the offer", in_training: "Training has started", completed: "Training completed", ended_early: "Training ended", rejected: "No action needed", removed: "No action needed", withdrawn: "No action needed", declined: "No action needed" };
const ACTION: Record<string, string> = { applied: "Application sent", shortlisted: "Shortlisted", interview: "Interview invite", matched: "Offer received", in_training: "Offer accepted, training started", completed: "Training completed", ended_early: "Training ended early", rejected: "Not selected", removed: "Removed after the company changed the role", withdrawn: "Withdrawn", declined: "Offer declined" };
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export let activityApps: ActivityApp[] = [];
export async function hydrateActivity() {
  const apps = await api<ApiAppFull[]>("/students/me/applications");
  activityApps = apps.map((a) => ({
    id: a.id, opportunityId: a.opportunityId, status: STATUS[a.stage] ?? "Applied", matchScore: a.matchAtApply, appliedAt: a.appliedAt.slice(0, 10), updatedAt: a.updatedAt.slice(0, 10), nextAction: NEXT[a.stage] ?? "", title: a.opportunity.title, companyName: a.opportunity.company.name, companyId: a.opportunity.company.id, interviewId: a.interviews?.[0]?.id, interviewStatus: a.interviews?.[0]?.status, interviewDate: a.interviews?.[0]?.status === "scheduled" ? a.interviews[0].at.slice(0, 16) : undefined,
    history: a.history.map((h) => ({ date: when(h.createdAt), action: ACTION[h.toStage] ?? h.toStage, actor: h.changedByUserId ? (h.toStage === "applied" || h.toStage === "withdrawn" ? "You" : a.opportunity.company.name) : "Matchline", note: h.reason ?? undefined })),
  }));
  return activityApps;
}
export const withdrawApp = (id: string, reason: string) => api(`/students/me/applications/${id}/withdraw`, { method: "POST", body: { reason } });
export const replyOffer = (id: string, accept: boolean) => api(`/students/me/applications/${id}/offer`, { method: "POST", body: { accept } });

export type ThreadMsg = { id: string; fromRole: "student" | "company"; authorName: string; text: string; createdAt: string };
export const loadThread = (interviewId: string) => api<{ status: string; messages: ThreadMsg[] }>(`/interviews/${interviewId}/messages`);
export const sendQuestion = (interviewId: string, text: string) => api<ThreadMsg>(`/students/me/interviews/${interviewId}/messages`, { method: "POST", body: { text } });
