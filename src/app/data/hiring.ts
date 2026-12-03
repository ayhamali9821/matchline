import { useSyncExternalStore } from "react";
import { MOCK_TODAY, daysBetween } from "./opportunityDetails";

// Company-side hiring data (Stellar Cloud, c1) shared by the company portal and the
// student portal: stages, interviews, offers and post-interview rejections with
// calibration. Mock only, kept in this browser so both portals see the same journey;
// the backend will own all of this, including the calibration maths below.

export type Stage = "Applied" | "Shortlisted" | "Interview" | "Matched" | "In Training" | "Rejected";
export const STAGES: Stage[] = ["Applied", "Shortlisted", "Interview", "Matched", "In Training"];

export interface CandidateSkill { id?: string; name: string; level: number; project?: string; achievement?: string }
export interface Candidate {
  id: string; name: string; university: string; major: string; year: number; available: boolean;
  skills: CandidateSkill[];          // technical, level 0 to 10 as the student declared it
  traits: { name: string; level: number }[]; // behavioural traits, 0 to 5
  interests: string[];
  /** API mode: real trust data from the backend (otherwise candidateTrust makes demo values). */
  real?: { type: string; verified: boolean; verifiedSkills: Record<string, number>; soft: Record<string, number> };
}

export type RejectReason = "better-fit" | "skill" | "behavior" | "both";
export type Severity = "mild" | "clear" | "severe";
export interface Rejection {
  when: "screen" | "interview"; reason?: RejectReason; date: string;
  skills?: { name: string; declared: number; observed: number }[];
  traits?: { name: string; severity: Severity }[];
}

export interface InterviewMessage { from: "student" | "company"; text: string; at: string; by?: string; read?: boolean }
export const MESSAGE_MAX = 300;
export type InterviewMode = "Online" | "On site";
export type InterviewStatus = "pending" | "scheduled" | "reschedule-requested" | "completed" | "cancelled";
export interface Interview {
  at: string; mode: InterviewMode; done: boolean;
  location?: string;             // on-site interviews
  status?: InterviewStatus;      // "pending": the student has not answered the invitation yet
  duration?: number;             // minutes
  interviewer?: string;
  link?: string;
  invitedAt?: string;
  remindedAt?: string;
  cancelReason?: string;
  requestNote?: string;          // the student's reason when asking for another time
  messages?: InterviewMessage[]; // short questions about this interview, and the company's replies
}
export const interviewStatus = (i: Interview): InterviewStatus => i.status === "cancelled" ? "cancelled" : i.done ? "completed" : i.status ?? "scheduled";

/** The company's decision after an interview (plan V2 company 5). The backend applies the effect. */
export type Verdict = "as-described" | "stronger" | "weaker";
export interface InterviewDecision {
  decision: "offer" | "not-selected"; reason?: RejectReason;
  skills: { name: string; declared: number; verdict: Verdict; gap?: number; evidence?: "valid" | "not-valid"; evidenceReason?: string }[];
  soft: { name: string; verdict: Verdict; gap?: number }[];
  feedback: string; privateNote: string; idChecked: boolean; date: string;
}
export interface Entry {
  id: string; candidateId: string; opportunityId: string; stage: Stage;
  decision?: InterviewDecision;
  noShow?: boolean;
  match: number; breakdown: { tech: number; behavior: number; culture: number };
  appliedAt: string; updatedAt: string;
  interview?: Interview;
  offer?: { sentAt: string; accepted?: boolean };
  rejection?: Rejection;
  notes?: string;
  /** API mode: when the training ended, and whether the company already reviewed it. */
  trainingEndedAt?: string; trainingEnded?: "completed" | "ended_early"; trainingReviewed?: boolean;
}

export let COMPANY_ID = "c1";
export let COMPANY_NAME = "Stellar Cloud";
export const COMPANY_ROLES = ["o1", "o3", "o4"];

const P = (n: string, l: number, project?: string, achievement?: string): CandidateSkill => ({ name: n, level: l, project, achievement });
export const CANDIDATES: Candidate[] = [
  { id: "s1", name: "Alex Chen", university: "Stanford", major: "Computer Science", year: 2026, available: true,
    skills: [P("React", 9, "github.com/alexc/taskboard", "Built a drag-and-drop task board used by 40 classmates"), P("TypeScript", 8, "github.com/alexc/typed-forms", "Typed form library with 100% test coverage"), P("Node.js", 6, "github.com/alexc/notes-api", "REST API with auth and rate limiting")],
    traits: [{ name: "Communication", level: 4 }, { name: "Teamwork", level: 5 }, { name: "Accountability", level: 4 }], interests: ["Frontend Development", "UI/UX"] },
  { id: "s3", name: "Maya Patel", university: "UCLA", major: "Software Engineering", year: 2026, available: true,
    skills: [P("React", 8, "github.com/mayap/recipes", "Recipe app with offline mode"), P("Node.js", 8, "github.com/mayap/queue", "Job queue handling 10k jobs a day in a club project"), P("TypeScript", 7)],
    traits: [{ name: "Communication", level: 5 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 4 }], interests: ["Backend Development", "Frontend Development"] },
  { id: "s4", name: "Omar Haddad", university: "UT Austin", major: "Computer Science", year: 2027, available: true,
    skills: [P("TypeScript", 7, "github.com/omarh/cli"), P("Git", 8), P("React", 5)],
    traits: [{ name: "Communication", level: 3 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 5 }], interests: ["Backend Development"] },
  { id: "s5", name: "Lena Kim", university: "MIT", major: "EECS", year: 2026, available: true,
    skills: [P("React", 7, "github.com/lenak/portfolio", "Portfolio with an accessible component kit"), P("Figma", 9), P("TypeScript", 5)],
    traits: [{ name: "Communication", level: 5 }, { name: "Teamwork", level: 5 }, { name: "Accountability", level: 4 }], interests: ["UI/UX", "Frontend Development"] },
  { id: "s6", name: "Sam Rivera", university: "NYU", major: "Data Science", year: 2026, available: true,
    skills: [P("SQL", 8), P("Python", 8), P("React", 4)],
    traits: [{ name: "Communication", level: 4 }, { name: "Teamwork", level: 3 }, { name: "Accountability", level: 4 }], interests: ["Data & Analytics"] },
  { id: "s7", name: "Noor Aziz", university: "Georgia Tech", major: "Computer Science", year: 2027, available: true,
    skills: [P("React", 6), P("TypeScript", 6), P("Kubernetes", 4)],
    traits: [{ name: "Communication", level: 4 }, { name: "Teamwork", level: 5 }, { name: "Accountability", level: 3 }], interests: ["Backend Development"] },
  { id: "s8", name: "Priya Shah", university: "CMU", major: "HCI", year: 2027, available: true,
    skills: [P("Figma", 9, "behance.net/priyas", "Redesigned the campus app sign-up, drop-off down 30%"), P("User Research", 8), P("React", 5)],
    traits: [{ name: "Communication", level: 5 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 4 }], interests: ["UI/UX"] },
  { id: "s9", name: "Daniel Okafor", university: "Michigan", major: "Computer Engineering", year: 2026, available: true,
    skills: [P("Node.js", 7), P("PostgreSQL", 7), P("TypeScript", 7)],
    traits: [{ name: "Communication", level: 3 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 5 }], interests: ["Backend Development"] },
  { id: "s10", name: "Hana Yousef", university: "University of Jordan", major: "Computer Science", year: 2026, available: true,
    skills: [P("React", 8, "github.com/hanay/clinic", "Clinic booking app used by a real clinic"), P("TypeScript", 8), P("SQL", 7)],
    traits: [{ name: "Communication", level: 5 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 5 }], interests: ["Frontend Development", "Data & Analytics"] },
  { id: "s11", name: "Karim Nasser", university: "JUST", major: "Software Engineering", year: 2027, available: true,
    skills: [P("Node.js", 8, "github.com/karimn/chat"), P("PostgreSQL", 7), P("Kubernetes", 6)],
    traits: [{ name: "Communication", level: 4 }, { name: "Teamwork", level: 5 }, { name: "Accountability", level: 4 }], interests: ["Backend Development"] },
  { id: "s12", name: "Leila Haddad", university: "PSUT", major: "Data Science", year: 2026, available: false,
    skills: [P("Python", 9), P("SQL", 9), P("Machine Learning", 7)],
    traits: [{ name: "Communication", level: 4 }, { name: "Teamwork", level: 4 }, { name: "Accountability", level: 5 }], interests: ["Data & Analytics", "AI / Machine Learning"] },
  { id: "s13", name: "Yusuf Ali", university: "German Jordanian University", major: "Computer Engineering", year: 2027, available: true,
    skills: [P("React", 6), P("Figma", 7, "behance.net/yusufa"), P("User Research", 6)],
    traits: [{ name: "Communication", level: 5 }, { name: "Teamwork", level: 5 }, { name: "Accountability", level: 3 }], interests: ["UI/UX", "Frontend Development"] },
];

const E = (id: string, c: string, o: string, stage: Stage, match: number, b: [number, number, number], applied: string, updated: string, extra: Partial<Entry> = {}): Entry =>
  ({ id, candidateId: c, opportunityId: o, stage, match, breakdown: { tech: b[0], behavior: b[1], culture: b[2] }, appliedAt: applied, updatedAt: updated, ...extra });

const INITIAL: Entry[] = [
  E("e1", "s1", "o1", "Interview", 94, [92, 95, 100], "2026-05-08", "2026-05-13", { interview: { at: "2026-05-18T10:00", mode: "Online", done: false, status: "scheduled", duration: 60, interviewer: "Sarah Park", link: "https://meet.example.com/abc123", invitedAt: "2026-05-16T14:30", messages: [{ from: "student", text: "Will there be a live coding part? Should I have my editor ready?", at: "2026-05-16T18:10" }] } }),
  E("e2", "s3", "o1", "Interview", 88, [86, 92, 90], "2026-05-07", "2026-05-14", { interview: { at: "2026-05-14T14:00", mode: "On site", location: "Building A, Room 301", done: true, status: "completed", duration: 45, interviewer: "John Smith", invitedAt: "2026-05-10T09:00" } }),
  E("e3", "s5", "o1", "Shortlisted", 81, [76, 95, 90], "2026-05-11", "2026-05-13"),
  E("e4", "s4", "o1", "Applied", 72, [70, 76, 80], "2026-05-15", "2026-05-15"),
  E("e5", "s7", "o1", "Applied", 66, [62, 74, 70], "2026-05-16", "2026-05-16"),
  E("e6", "s1", "o3", "Interview", 82, [78, 90, 90], "2026-05-06", "2026-05-14", { interview: { at: "2026-05-22T11:30", mode: "Online", done: false, status: "pending", duration: 45, interviewer: "John Smith", link: "https://meet.example.com/xyz789", invitedAt: "2026-05-16T09:00" } }),
  E("e7", "s9", "o3", "Interview", 85, [88, 78, 85], "2026-05-05", "2026-05-12", { interview: { at: "2026-05-12T09:30", mode: "Online", done: true, status: "completed", duration: 60, interviewer: "Sarah Park", link: "https://meet.example.com/def456", invitedAt: "2026-05-08T11:00" } }),
  E("e8", "s3", "o3", "Matched", 87, [88, 86, 85], "2026-05-02", "2026-05-15", { offer: { sentAt: "2026-05-15" } }),
  E("e9", "s6", "o3", "Applied", 58, [50, 72, 70], "2026-05-16", "2026-05-16"),
  E("e10", "s8", "o4", "Shortlisted", 90, [91, 90, 88], "2026-05-12", "2026-05-14"),
  E("e11", "s5", "o4", "Applied", 84, [86, 84, 80], "2026-05-14", "2026-05-14"),
  E("e12", "s4", "o4", "In Training", 76, [72, 80, 85], "2026-04-10", "2026-05-01", { offer: { sentAt: "2026-04-25", accepted: true } }),
];

// Earlier interview rejections of these students by other companies (for calibration).
export interface CalibrationRecord { candidateId: string; companyId: string; date: string; skill?: string; declared?: number; observed?: number; trait?: string; severity?: Severity }
const OTHER_RECORDS: CalibrationRecord[] = [
  { candidateId: "s1", companyId: "c2", date: "2026-04-20", skill: "Node.js", declared: 6, observed: 4 },
];

export interface Interviewer { id?: string; name: string; title: string }
type State = { entries: Entry[]; records: CalibrationRecord[]; appeals: string[]; invites: { candidateId: string; opportunityId: string; date: string }[]; saved: string[]; interviewers: Interviewer[] };
const INTERVIEWERS: Interviewer[] = [{ name: "Sarah Park", title: "Senior Frontend Engineer" }, { name: "John Smith", title: "Engineering Manager" }];
export const COMPANY_ADDRESS = "Building A, Room 301, 500 Market St, San Francisco";
const KEY = "matchline-hiring-v4";
let state: State = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw?.entries) return raw as State;
  } catch { /* storage blocked */ }
  return { entries: INITIAL, records: OTHER_RECORDS, appeals: [], invites: [], saved: [], interviewers: INTERVIEWERS };
})();
const subs = new Set<() => void>();
function set(fn: (s: State) => State) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}
export function useHiring() {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}
export function resetHiring() { set(() => ({ entries: INITIAL, records: OTHER_RECORDS, appeals: [], invites: [], saved: [], interviewers: INTERVIEWERS })); }

export const candidateById = (id: string) => CANDIDATES.find((c) => c.id === id)!;
export const getHiring = () => state;
export const entryById = (id: string) => state.entries.find((e) => e.id === id);

// ── API mode ──
// The company pages keep reading this store. With the API on, companyData.ts fills it from the
// backend and registers `remote`: each action below then asks the backend and reloads, instead of
// changing the local copy.
export interface Remote {
  move(id: string, stage: "shortlisted" | "rejected", reason?: string): Promise<unknown>;
  schedule(id: string, at: string, mode: InterviewMode, extra: Partial<Interview>): Promise<unknown>;
  cancel(id: string, reason: string): Promise<unknown>;
  done(id: string): Promise<unknown>;
  keep(id: string): Promise<unknown>;
  message(id: string, text: string): Promise<unknown>;
  decide(id: string, d: Omit<InterviewDecision, "date">): Promise<unknown>;
  invite(candidateId: string, opportunityId: string): Promise<unknown>;
  withdrawOffer(id: string, reason: string): Promise<unknown>;
  endTraining(id: string, completed: boolean): Promise<unknown>;
  interviewers(list: Interviewer[]): Promise<unknown>;
}
export const apiMode = () => !!remote;
/** The company takes back an offer (or a placement) with a reason the student sees. */
export const withdrawOffer = (id: string, reason: string) => viaApi((r) => r.withdrawOffer(id, reason)) || rejectAtScreen(id);
/** API mode: the company ends a training (completed, or ended early). The training review comes due. */
export const endTraining = (id: string, completed: boolean) => { viaApi((r) => r.endTraining(id, completed)); };
let remote: Remote | null = null;
export function setRemote(r: Remote, company: { id: string; name: string }) { remote = r; COMPANY_ID = company.id; COMPANY_NAME = company.name; }
/** Replace the store with backend data (API mode). Not saved on the device. */
let apiScores: Record<string, Record<string, number>> | null = null;
export function loadFromApi(entries: Entry[], candidates: Candidate[], roles: string[], scores: Record<string, Record<string, number>> = {}, interviewers: Interviewer[] = []) {
  apiScores = scores;
  CANDIDATES.splice(0, CANDIDATES.length, ...candidates);
  COMPANY_ROLES.splice(0, COMPANY_ROLES.length, ...roles);
  state = { ...state, entries, records: [], appeals: [], invites: [], interviewers };
  subs.forEach((s) => s());
}
/** Runs a backend action; on failure the reason shows as a toast (the caller already updated nothing). */
let onRemoteError: (e: Error) => void = () => undefined;
export const setRemoteErrorHandler = (fn: (e: Error) => void) => { onRemoteError = fn; };
const viaApi = (fn: (r: Remote) => Promise<unknown>) => { if (!remote) return false; fn(remote).catch(onRemoteError); return true; };
const patch = (id: string, p: Partial<Entry>) => set((s) => ({ ...s, entries: s.entries.map((e) => (e.id === id ? { ...e, ...p, updatedAt: MOCK_TODAY } : e)) }));

export const moveTo = (id: string, stage: Stage) => { if (stage === "Shortlisted" && viaApi((r) => r.move(id, "shortlisted"))) return; patch(id, { stage }); };
export const scheduleInterview = (id: string, at: string, mode: InterviewMode, extra: Partial<Interview> = {}) =>
  viaApi((r) => r.schedule(id, at, mode, extra)) || patch(id, { stage: "Interview", interview: { at, mode, done: false, status: "pending", duration: 45, invitedAt: `${MOCK_TODAY}T09:00`, ...extra } });
/** Interviewers are managed in the company profile; schedule dialogs list only these. */
export const setInterviewers = (list: Interviewer[]) => viaApi((r) => r.interviewers(list)) || set((s) => ({ ...s, interviewers: list }));
const patchInterview = (id: string, p: Partial<Interview>) => {
  const e = state.entries.find((x) => x.id === id);
  if (e?.interview) patch(id, { interview: { ...e.interview, ...p } });
};
export const rescheduleInterview = (id: string, at: string, p: Partial<Interview> = {}) => viaApi((r) => r.schedule(id, at, p.mode ?? state.entries.find((x) => x.id === id)?.interview?.mode ?? "Online", p)) || patchInterview(id, { at, status: "pending", requestNote: undefined, ...p });
export const cancelInterview = (id: string, reason: string) => {
  if (viaApi((r) => r.cancel(id, reason))) return;
  const e = state.entries.find((x) => x.id === id);
  if (e?.interview) patch(id, { stage: "Shortlisted", interview: { ...e.interview, status: "cancelled", cancelReason: reason } });
};
export const sendReminder = (id: string) => patchInterview(id, { remindedAt: `${MOCK_TODAY}T12:00` });
/** A short question or reply about one interview (300 characters at most). */
export const addInterviewMessage = (id: string, from: "student" | "company", text: string, by?: string) => {
  const e = state.entries.find((x) => x.id === id);
  if (!e?.interview || !text.trim()) return;
  if (from === "company" && viaApi((r) => r.message(id, text.trim()))) return;
  const msg: InterviewMessage = { from, text: text.trim().slice(0, MESSAGE_MAX), at: `${MOCK_TODAY}T${new Date().toTimeString().slice(0, 5)}`, by };
  patchInterview(id, { messages: [...(e.interview.messages ?? []), msg] });
};
/** Questions from the student that the company has not answered yet. */
export const openQuestions = (e: Entry) => {
  const m = e.interview?.messages ?? [];
  let n = 0;
  for (const x of m) n = x.from === "student" ? n + 1 : 0;
  return n;
};
/** Replies from the company the student has not seen yet. */
export const unreadReplies = (e: Entry) => (e.interview?.messages ?? []).filter((m) => m.from === "company" && !m.read).length;
export const markRepliesRead = (id: string) => {
  const e = state.entries.find((x) => x.id === id);
  if (e?.interview?.messages?.some((m) => m.from === "company" && !m.read)) patchInterview(id, { messages: e.interview.messages.map((m) => (m.from === "company" ? { ...m, read: true } : m)) });
};

/** Student side: accept an interview invitation, or ask for another time. */
export const studentAcceptInterview = (id: string) => patchInterview(id, { status: "scheduled" });
export const studentRequestReschedule = (id: string, note: string) => patchInterview(id, { status: "reschedule-requested", requestNote: note });
export const acceptRequestedTime = (id: string) => viaApi((r) => r.keep(id)) || patchInterview(id, { status: "scheduled", requestNote: undefined });

/** Talent search: invite a student who has not applied, and the company's saved list. */
export const inviteToApply = (candidateId: string, opportunityId: string) =>
  viaApi((r) => r.invite(candidateId, opportunityId)) || set((s) => ({ ...s, invites: s.invites.some((i) => i.candidateId === candidateId && i.opportunityId === opportunityId) ? s.invites : [...s.invites, { candidateId, opportunityId, date: MOCK_TODAY }] }));
export const toggleSaved = (candidateId: string) => set((s) => ({ ...s, saved: s.saved.includes(candidateId) ? s.saved.filter((x) => x !== candidateId) : [...s.saved, candidateId] }));
export const markInterviewDone = (id: string) => {
  if (viaApi((r) => r.done(id))) return;
  const e = state.entries.find((x) => x.id === id);
  if (e?.interview) patch(id, { interview: { ...e.interview, done: true, status: "completed" } });
};
export const sendOffer = (id: string) => patch(id, { stage: "Matched", offer: { sentAt: MOCK_TODAY } });
/** Student accepts: training starts and the student is locked out of other roles. */
export const acceptOffer = (id: string) => {
  const e = state.entries.find((x) => x.id === id);
  if (!e?.offer) return;
  set((s) => ({
    ...s,
    entries: s.entries.map((x) =>
      x.id === id ? { ...x, stage: "In Training", offer: { ...e.offer!, accepted: true }, updatedAt: MOCK_TODAY }
      : x.candidateId === e.candidateId && x.stage !== "Rejected" && x.stage !== "In Training" ? { ...x, stage: "Rejected", rejection: { when: "screen", date: MOCK_TODAY }, updatedAt: MOCK_TODAY }
      : x),
  }));
};
export const setEntryNotes = (id: string, notes: string) => set((s) => ({ ...s, entries: s.entries.map((e) => (e.id === id ? { ...e, notes } : e)) }));

/** Screening rejection (before an interview): no calibration, no effect on the student. */
export const rejectAtScreen = (id: string) => viaApi((r) => r.move(id, "rejected", "The company chose other applicants for this role.")) || patch(id, { stage: "Rejected", rejection: { when: "screen", date: MOCK_TODAY } });

/** Post-interview rejection with calibration. */
export function rejectAfterInterview(id: string, r: Omit<Rejection, "when" | "date">) {
  const e = state.entries.find((x) => x.id === id)!;
  const recs: CalibrationRecord[] = [
    ...(r.skills ?? []).filter((k) => k.observed < k.declared).map((k) => ({ candidateId: e.candidateId, companyId: COMPANY_ID, date: MOCK_TODAY, skill: k.name, declared: k.declared, observed: k.observed })),
    ...(r.traits ?? []).map((t) => ({ candidateId: e.candidateId, companyId: COMPANY_ID, date: MOCK_TODAY, trait: t.name, severity: t.severity })),
  ];
  set((s) => ({
    ...s,
    records: r.reason === "better-fit" ? s.records : [...s.records, ...recs],
    entries: s.entries.map((x) => (x.id === id ? { ...x, stage: "Rejected", rejection: { ...r, when: "interview", date: MOCK_TODAY }, updatedAt: MOCK_TODAY } : x)),
  }));
}
/** Decision after an interview: offer or not selected, with ratings for every shared skill. */
export function decideAfterInterview(id: string, d: Omit<InterviewDecision, "date">) {
  if (viaApi((r) => r.decide(id, d))) return;
  const e = state.entries.find((x) => x.id === id)!;
  const recs: CalibrationRecord[] = [
    ...d.skills.filter((k) => k.verdict === "weaker").map((k) => ({ candidateId: e.candidateId, companyId: COMPANY_ID, date: MOCK_TODAY, skill: k.name, declared: k.declared, observed: Math.max(0, k.declared - (k.gap ?? 1)) })),
    ...d.soft.filter((k) => k.verdict === "weaker").map((k) => ({ candidateId: e.candidateId, companyId: COMPANY_ID, date: MOCK_TODAY, trait: k.name, severity: ((k.gap ?? 1) <= 2 ? "mild" : (k.gap ?? 1) <= 3 ? "clear" : "severe") as Severity })),
  ];
  const decision = { ...d, date: MOCK_TODAY };
  set((s) => ({
    ...s,
    records: d.reason === "better-fit" ? s.records : [...s.records, ...recs],
    entries: s.entries.map((x) => (x.id !== id ? x : d.decision === "offer"
      ? { ...x, stage: "Matched" as Stage, offer: { sentAt: MOCK_TODAY }, decision, updatedAt: MOCK_TODAY }
      : { ...x, stage: "Rejected" as Stage, rejection: { when: "interview", date: MOCK_TODAY, reason: d.reason, skills: d.skills.filter((k) => k.verdict === "weaker").map((k) => ({ name: k.name, declared: k.declared, observed: Math.max(0, k.declared - (k.gap ?? 1)) })) }, decision, updatedAt: MOCK_TODAY })),
  }));
}
/** The student didn't come and didn't cancel in time. */
export const markNoShow = (id: string) => set((s) => ({ ...s, entries: s.entries.map((x) => (x.id === id && x.interview ? { ...x, noShow: true, interview: { ...x.interview, status: "cancelled" as InterviewStatus }, updatedAt: MOCK_TODAY } : x)) }));

export const requestReview = (candidateId: string) => set((s) => ({ ...s, appeals: s.appeals.includes(candidateId) ? s.appeals : [...s.appeals, candidateId] }));

// ── Calibration (mirrors the planned backend rules) ─────────────────────────────
// 1. First gap report for a skill or trait: no change (silent watch, private tip).
// 2. From a second, different company: skill drops by min(0.25, 0.125 x gap);
//    trait drops by 0.10 / 0.20 / 0.25 for mild / clear / severe. Skills under 8 lose
//    the "advanced" badge.
// 3. Two or more companies with a gap of 4 or more: flagged for an admin.
// 4. Recovery: a later offer from any company gives half of the deductions back.
export const SEVERITY_STEP: Record<Severity, number> = { mild: 0.1, clear: 0.2, severe: 0.25 };

export function calibrationFor(candidateId: string, records = state.records, entries = state.entries) {
  const mine = records.filter((r) => r.candidateId === candidateId).sort((a, b) => a.date.localeCompare(b.date));
  const recovered = entries.some((e) => e.candidateId === candidateId && e.offer);
  const out = new Map<string, { kind: "skill" | "trait"; reports: number; companies: Set<string>; deduction: number; bigGaps: Set<string> }>();
  for (const r of mine) {
    const key = r.skill ?? r.trait!;
    const cur = out.get(key) ?? { kind: r.skill ? "skill" as const : "trait" as const, reports: 0, companies: new Set<string>(), deduction: 0, bigGaps: new Set<string>() };
    const newCompany = !cur.companies.has(r.companyId);
    if (cur.reports > 0 && newCompany) {
      cur.deduction += r.skill ? Math.min(0.25, 0.125 * Math.max(0, (r.declared ?? 0) - (r.observed ?? 0))) : SEVERITY_STEP[r.severity!];
    }
    if (r.skill && (r.declared ?? 0) - (r.observed ?? 0) >= 4) cur.bigGaps.add(r.companyId);
    if (r.severity === "severe") cur.bigGaps.add(r.companyId);
    cur.reports += 1; cur.companies.add(r.companyId);
    out.set(key, cur);
  }
  return [...out.entries()].map(([name, v]) => ({
    name, kind: v.kind, reports: v.reports, companies: v.companies.size,
    deduction: Math.round((recovered ? v.deduction / 2 : v.deduction) * 100) / 100,
    flagged: v.bigGaps.size >= 2,
  }));
}

/** What the student sees: a private tip per skill or trait, never a company or a number. */
export function studentTips(candidateId: string) {
  return calibrationFor(candidateId).map((c) => c.name);
}

export const waitingDays = (e: Entry) => daysBetween(e.interview?.done ? e.interview.at.slice(0, 10) : e.updatedAt, MOCK_TODAY);
export const needsDecision = (e: Entry) => e.stage === "Interview" && !!e.interview?.done;

/** Rule-based match of any student against one of the company's roles (talent search).
 *  Tech 60%: required skills the student lists, by level. Behaviour 25%: trait levels.
 *  Interests 15%: overlap with the role's interest areas. The backend will own this. */
import { OPPORTUNITIES as ALL_OPPS } from "./opportunityDetails";
export function roleMatch(c: Candidate, opportunityId: string) {
  if (apiScores) return apiScores[c.id]?.[opportunityId] ?? 0;
  const o = ALL_OPPS.find((x) => x.id === opportunityId);
  if (!o) return 0;
  const req = [...o.matchDetails.strong, ...o.matchDetails.missing].map((s) => s.toLowerCase());
  const tech = req.length ? req.reduce((n, r) => n + (c.skills.find((s) => s.name.toLowerCase() === r)?.level ?? 0) / 10, 0) / req.length : 0;
  const behavior = c.traits.length ? c.traits.reduce((n, t) => n + t.level / 5, 0) / c.traits.length : 0;
  const interests = o.interests.length ? o.interests.filter((i) => c.interests.includes(i)).length / o.interests.length : 0;
  return Math.round((tech * 0.6 + behavior * 0.25 + interests * 0.15) * 100);
}
