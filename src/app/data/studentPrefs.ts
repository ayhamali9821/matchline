import { useSyncExternalStore } from "react";

// Small per-browser store for the student's own choices (follows, notes, reminders,
// compare list). Mock only: the backend will save these per account. Storage can be
// blocked, so every read and write is guarded and the app works without it.

type Prefs = {
  follows: string[];             // company ids
  notes: Record<string, string>; // application id -> note
  reminders: string[];           // application ids with a day-before reminder
  compare: string[];             // opportunity ids (max 2)
};
const KEY = "matchline-student-prefs";
const EMPTY: Prefs = { follows: [], notes: {}, reminders: ["app3", "app4"], compare: [] };

let state: Prefs = (() => {
  try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return EMPTY; }
})();
const subs = new Set<() => void>();

export function setPrefs(fn: (p: Prefs) => Prefs) {
  state = fn(state);
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage blocked */ }
  subs.forEach((s) => s());
}

export function usePrefs(): Prefs {
  return useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => state, () => state);
}

export const toggleIn = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
