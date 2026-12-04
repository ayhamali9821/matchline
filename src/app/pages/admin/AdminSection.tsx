import React from "react";
import { Navigate, NavLink, Outlet, useLocation } from "react-router";
import { useAdmin, workQueue } from "../../data/admin";
import { cn } from "../../utils/cn";

// Admin navigation, 6 tabs (plan/UX_REVIEW_PLAN.md section 3). Each tab groups existing pages as
// inner tabs; a page keeps its own ?tab= filters. Old links redirect here with their query kept.

export const SECTIONS = {
  queue: { title: "Waiting for you", tabs: [["verification", "Company verification"], ["reports", "Reports"], ["requests", "Requests"], ["feedback", "Feedback"]] },
  people: { title: "People", tabs: [["users", "Students & companies"], ["trust", "Trust & credibility"]] },
  matching: { title: "Matching", tabs: [["skills", "Skills & tracks"], ["algorithm", "Algorithm & assessment"]] },
  settings: { title: "Settings", tabs: [["rules", "Rules & limits"], ["universities", "Universities & sectors"], ["admins", "Admins & my account"]] },
} as const;
export type SectionId = keyof typeof SECTIONS;

/** Count of open items per queue tab, for the badges. */
function useQueueCounts(): Record<string, number> {
  const a = useAdmin();
  const q = workQueue(a);
  const by = (kinds: string[]) => q.filter((x) => kinds.includes(x.kind)).length;
  return { verification: by(["Companies"]), reports: by(["Reports", "Company reports", "Feedback disputes", "Evidence"]), requests: by(["Requests", "Accounts"]), feedback: by(["Feedback"]) };
}

export function useWaitingCount() { const c = useQueueCounts(); return Object.values(c).reduce((n, x) => n + x, 0); }

export function AdminSection({ id }: { id: SectionId }) {
  const s = SECTIONS[id];
  const counts = useQueueCounts();
  const { search } = useLocation();
  const keep = (tab: string) => (tab === "users" ? search : ""); // inner filters are per page
  return (
    <div className="space-y-6">
      <nav aria-label={s.title} className="flex gap-1 overflow-x-auto border-b border-divider">
        {s.tabs.map(([tab, label]) => (
          <NavLink key={tab} to={`/admin/${id}/${tab}${keep(tab)}`}
            className={({ isActive }) => cn("-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              isActive ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {label}
            {id === "queue" && counts[tab] > 0 && <span className="rounded-full bg-danger px-1.5 text-xs font-bold text-white tabular-nums">{counts[tab]}</span>}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  );
}

/** Redirect an old admin URL to its new place, keeping ?query and #hash. */
export function Moved({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`${to}${search}${hash}`} replace />;
}
