import { getLimit } from "./config";

// Admin session (plan V2 phase 3; BACKEND_HANDOFF.md section 4 "Admin login").
// The admin portal is reached only at ADMIN_LOGIN_PATH (no link anywhere). A session needs the
// password step and the MFA code; it ends after the admin-set idle time. Failed sign-ins lock the
// form for the admin-set minutes. The real checks run in the backend; this mirrors them for the UI.

export const ADMIN_LOGIN_PATH = "/aba-9821A/login";
const SESSION = "matchline-admin-session";
const FAILS = "matchline-admin-fails";

type Session = { email: string; lastActive: number };
const read = <T,>(k: string, store: Storage): T | null => { try { return JSON.parse(store.getItem(k) ?? "null"); } catch { return null; } };
const write = (k: string, v: unknown, store: Storage) => { try { store.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } };

export function adminSession(): Session | null {
  const s = read<Session>(SESSION, sessionStorage);
  if (!s) return null;
  if (Date.now() - s.lastActive > getLimit("admin.idle_minutes") * 60_000) { endAdminSession(); return null; }
  return s;
}
export function startAdminSession(email: string) { write(SESSION, { email, lastActive: Date.now() }, sessionStorage); write(FAILS, { count: 0, until: 0 }, localStorage); }
export function touchAdminSession() { const s = read<Session>(SESSION, sessionStorage); if (s) write(SESSION, { ...s, lastActive: Date.now() }, sessionStorage); }
export function endAdminSession() { try { sessionStorage.removeItem(SESSION); } catch { /* storage blocked */ } }

/** Minutes left on a lock, or 0. */
export function lockMinutesLeft(): number {
  const f = read<{ count: number; until: number }>(FAILS, localStorage);
  return f && f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 60_000) : 0;
}
/** Record a failed sign-in; returns attempts left (0 means it is now locked). */
export function recordAdminFailure(): number {
  const f = read<{ count: number; until: number }>(FAILS, localStorage) ?? { count: 0, until: 0 };
  const count = f.count + 1, max = getLimit("admin.login_attempts");
  if (count >= max) { write(FAILS, { count: 0, until: Date.now() + getLimit("admin.lock_minutes") * 60_000 }, localStorage); return 0; }
  write(FAILS, { count, until: 0 }, localStorage);
  return max - count;
}

/** Keep search engines away from admin pages. */
export function useNoIndex() {
  if (typeof document === "undefined") return;
  let m = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
  if (!m) { m = document.createElement("meta"); m.name = "robots"; document.head.appendChild(m); }
  m.content = "noindex, nofollow";
}
