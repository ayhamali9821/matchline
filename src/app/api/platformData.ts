import { toast } from "sonner";
import { api, apiEnabled } from "./client";
import { setTaxonomy } from "../data/taxonomy";
import { applyServerLimits, setLimitSink } from "../data/config";
import { applyServerRules } from "../data/admin";

// Platform data every role shares: the taxonomy (fields, tracks, skills, interests, sectors,
// universities) and the admin's limits and rules. The backend is the source; admin edits go
// to it first-hand and the local stores stay the copy the UI reads.

type ServerTaxonomy = Parameters<Parameters<typeof setTaxonomy>[0]>[0];

export async function loadTaxonomy() {
  const t = await api<ServerTaxonomy & { softSkills?: unknown }>("/taxonomy");
  setTaxonomy((s) => ({ ...s, fields: t.fields, tracks: t.tracks, skills: t.skills, interests: t.interests, sectors: t.sectors, universities: t.universities }));
}

export async function loadSettings() {
  const s = await api<Record<string, unknown>>("/settings");
  applyServerLimits(s);
  if (s.rules && typeof s.rules === "object") applyServerRules(s.rules as Record<string, { on: boolean; value: number | string }>);
}

/** On app start, for everyone (signed in or not). */
export async function loadPlatform() {
  if (!apiEnabled) return;
  await Promise.all([loadTaxonomy().catch((e) => console.warn("Taxonomy", e)), loadSettings().catch((e) => console.warn("Settings", e))]);
}

const fail = (e: unknown) => { toast.error(e instanceof Error ? e.message : "Couldn't save. Try again."); return loadTaxonomy().catch(() => undefined); };

export type TaxonomyKind = "fields" | "tracks" | "skills" | "interests" | "sectors" | "universities";
/** Save one item (the local store already shows it). On error the store goes back to the server copy. */
export function pushTaxonomy(kind: TaxonomyKind, item: { id: string }, reason?: string) {
  if (!apiEnabled) return;
  void api(`/admin/taxonomy/${kind}/${encodeURIComponent(item.id)}`, { method: "PUT", body: { ...item, reason } }).catch(fail);
}
export function pushMerge(kind: "skills" | "tracks" | "sectors", from: string, into: string) {
  if (!apiEnabled) return;
  void api(`/admin/taxonomy/${kind}/merge`, { method: "POST", body: { from, into } }).then(loadTaxonomy).catch(fail);
}

export function pushSetting(key: string, value: unknown, reason?: string) {
  if (!apiEnabled) return Promise.resolve();
  return api(`/admin/settings/${encodeURIComponent(key)}`, { method: "PUT", body: { value, reason } })
    .catch((e) => { toast.error(e instanceof Error ? e.message : "Couldn't save. Try again."); return loadSettings().catch(() => undefined); });
}

// Limits saved from the Rules page go to the server; plan limits are stored per plan.
if (apiEnabled) setLimitSink((key, value) => void pushSetting(key, value));
