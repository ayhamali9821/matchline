import { useSyncExternalStore } from "react";
import { useProfile } from "./studentProfile";
import { useLimit } from "./config";
import { MOCK_TODAY, daysBetween } from "./opportunityDetails";

// Owner's rule (plan/UX_REVIEW_PLAN.md): the student's Feedback tab shows only while there is
// something to do: a review to write, or company feedback not read yet. Same checks as the page.

const SEEN_KEY = "matchline-student-feedback-seen";
let seen: string[] = (() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? "[]"); } catch { return []; } })();
const subs = new Set<() => void>();
export function markFeedbackSeen(ids: string[]) {
  seen = [...new Set([...seen, ...ids])];
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch { /* storage blocked */ }
  subs.forEach((f) => f());
}
const useSeen = () => useSyncExternalStore((cb) => { subs.add(cb); return () => { subs.delete(cb); }; }, () => seen, () => seen);

/** Reviews still to write and company feedback not opened yet. */
export function useFeedbackDue() {
  const p = useProfile();
  const windowDays = useLimit("feedback.window_days");
  const s = useSeen();
  let given: { company: string; interviewDate: string }[] = [];
  try { given = JSON.parse(localStorage.getItem("matchline-student-reviews") ?? "[]"); } catch { /* storage blocked */ }
  const happened = p.interviews.filter((i) => i.result !== "Waiting");
  const toWrite = happened.filter((i) => !i.rated && !given.some((g) => g.company === i.company && g.interviewDate === i.date) && windowDays - daysBetween(i.date, MOCK_TODAY) > 0).length;
  const unread = happened.filter((i) => i.feedback && !s.includes(i.id)).map((i) => i.id);
  return { toWrite, unread, total: toWrite + unread.length };
}
