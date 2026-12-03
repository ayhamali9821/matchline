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
  appliedIds = apps.filter((a) => !["withdrawn", "removed"].includes(a.stage)).map((a) => a.opportunityId);
}

export const applyTo = (opportunityId: string, note: string) => api("/students/me/applications", { method: "POST", body: { opportunityId, note: note.trim() || undefined } });
