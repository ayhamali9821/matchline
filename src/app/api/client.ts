// Matchline API client. All calls go to /api on the same origin:
//  - dev: Vite proxies /api to the backend (VITE_API_TARGET, default http://localhost:3000)
//  - production: server.mjs serves the app and proxies /api to the backend (BACKEND_URL)
// Same origin keeps the session cookie first-party, so browsers don't block it.
// With VITE_USE_API unset the app runs on its demo data, as before.

export const apiEnabled = import.meta.env.VITE_USE_API === "true";

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method: init.method ?? "GET",
    credentials: "same-origin",
    headers: init.body === undefined ? undefined : { "content-type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const m = (data as { message?: string | string[] }).message;
    throw new ApiError(res.status, Array.isArray(m) ? m.join(" ") : m ?? "Something went wrong. Try again.");
  }
  return data as T;
}

export type Me = { id: string; email: string; name: string; roles: ("student" | "company" | "admin")[]; mfa?: "setup" | "code" | null };
