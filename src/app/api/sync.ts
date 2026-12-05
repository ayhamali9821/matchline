import { toast } from "sonner";
import { api, apiEnabled, ApiError, type Me } from "./client";
import { getProfile, setProfile, type Profile } from "../data/studentProfile";
import { replaceSkills, type StudentSkill } from "../data/skillTrust";
import { loadPlatform } from "./platformData";
import { addAdminMessage, getMessagesForUser } from "../data/adminMessages";

// Each role's data loader is fetched only for that role, so other roles never download it.
const hydrateStudentOpportunities = () => import("./studentData").then((m) => m.hydrateStudentOpportunities());
const hydrateCompany = () => import("./companyData").then((m) => m.hydrateCompany());
const hydrateAdmin = () => import("./adminData").then((m) => m.hydrateAdmin());

// Keeps the local stores in step with the backend when the API is on. The stores stay the
// single source for the UI; the backend is the source of truth for what it owns.

let me: Me | null = null;
export const currentUser = () => me;

/** Profile fields the backend stores today. The rest stays local until its phase. */
type ServerProfile = Profile & { assessmentDone: boolean };
function applyProfile(p: ServerProfile) {
  const local = getProfile();
  setProfile({
    ...p,
    soft: Object.keys(p.soft).length ? p.soft : local.soft,
    interviews: p.interviews.length ? p.interviews : local.interviews,
  });
}

export async function hydrateStudent() {
  const [profile, skills] = await Promise.all([api<ServerProfile>("/students/me"), api<StudentSkill[]>("/students/me/skills")]);
  applyProfile(profile);
  replaceSkills(skills);
  await hydrateStudentOpportunities().catch(() => undefined);
}

/** On app start: restore the session, if any, and load the student's data. */
export async function bootstrapApi() {
  if (!apiEnabled) return;
  await loadPlatform();
  try {
    me = await api<Me>("/auth/me");
    if (me.roles.includes("student")) await hydrateStudent();
    if (me.roles.includes("company") && !me.mfa) await hydrateCompany().catch((e) => console.warn("Company data", e));
    if (me.roles.includes("admin") && !me.mfa) await hydrateAdmin().catch((e) => console.warn("Admin data", e));
    void pullNotifications();
  } catch (e) {
    if (!(e instanceof ApiError && e.status === 401)) console.warn("API unavailable", e);
  }
}

/** Server notifications appear in the bell (shown with the existing message list). Polled every minute. */
const DEMO_IDS = { student: "user-1", company: "user-3", admin: "user-5" } as const;
const seen = new Set<string>();
async function pullNotifications() {
  if (!me) return;
  const role = me.roles[0] as keyof typeof DEMO_IDS;
  try {
    const { items } = await api<{ items: { id: string; subject: string; body: string; readAt: string | null }[] }>("/notifications?unread=1");
    const existing = new Set(getMessagesForUser(DEMO_IDS[role]).map((m) => m.subject + m.body));
    for (const n of items.reverse()) if (!seen.has(n.id) && !existing.has(n.subject + n.body)) { seen.add(n.id); addAdminMessage({ recipientUserId: DEMO_IDS[role], senderAdminId: "matchline", senderLabel: "Matchline", subject: n.subject, body: n.body }); }
  } catch { /* offline or signed out */ }
}
if (apiEnabled) window.setInterval(pullNotifications, 60_000);

export async function login(email: string, password: string, role: "student" | "company" | "admin") {
  me = await api<Me>("/auth/login", { method: "POST", body: { email, password, role } });
  if (role === "student") await hydrateStudent();
  if (role === "company" && !me.mfa) await hydrateCompany().catch(() => undefined);
  return me; // me.mfa: "setup" | "code" asks for the second step (companies and admins)
}

export async function logout() {
  if (!apiEnabled) return;
  try { await api("/auth/logout", { method: "POST" }); } catch { /* already signed out */ }
  me = null;
}

const PROFILE_KEYS = ["phone", "city", "linkedin", "portfolio", "interests"] as const;
const PREF_KEYS = ["modes", "cities", "from", "to", "hours", "pay"] as const;
/** Send the backend-owned part of a profile change. Called after the local store updates. */
export function pushProfile(patch: Partial<Profile>) {
  if (!apiEnabled || !me?.roles.includes("student")) return;
  const body: Record<string, unknown> = {};
  for (const k of PROFILE_KEYS) if (k in patch) body[k] = patch[k];
  const prefs = Object.fromEntries(PREF_KEYS.filter((k) => k in patch).map((k) => [k, patch[k]]));
  if (Object.keys(prefs).length) body.preferences = prefs;
  if (!Object.keys(body).length) return;
  api<ServerProfile>("/students/me", { method: "PATCH", body }).then(applyProfile).catch((e: Error) => toast.error(`Not saved: ${e.message}`));
}

/** Run a skill change on the backend and take its result; on error reload the true state. */
export function pushSkills(path: string, method: "POST" | "DELETE", body?: unknown) {
  if (!apiEnabled || !me?.roles.includes("student")) return;
  api<StudentSkill[]>(`/students/me/skills${path}`, { method, body })
    .then(replaceSkills)
    .catch(async (e: Error) => { toast.error(`Not saved: ${e.message}`); replaceSkills(await api<StudentSkill[]>("/students/me/skills")); });
}

/** After the second sign-in step: load the company's data before the first page shows. */
export async function afterMfa() {
  if (me?.roles.includes("company")) await hydrateCompany().catch(() => undefined);
  if (me?.roles.includes("admin")) await hydrateAdmin().catch(() => undefined);
}

// Student sign-up (Register.tsx). The account is created at the account step so the email code
// can be sent; the rest of the wizard is saved in one call when the student finishes it.
export async function registerStudentAccount(body: { name: string; email: string; password: string; type: string; phone: string; universityId?: string }) {
  await api("/auth/register/student", { method: "POST", body });
  me = await api<Me>("/auth/me");
  await api("/auth/signup-code", { method: "POST" });
  return me;
}
export const resendSignupCode = () => api<{ verified: boolean }>("/auth/signup-code", { method: "POST" });
export const confirmSignupCode = (code: string) => api<{ verified: boolean }>("/auth/signup-code/confirm", { method: "POST", body: { code } });
export async function saveOnboarding(body: Record<string, unknown>) {
  await api("/students/me/onboarding", { method: "PUT", body });
  await hydrateStudent();
}
