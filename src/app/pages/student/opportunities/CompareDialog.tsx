import React from "react";
import { X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { MatchScore } from "../../../components/ui/MatchScore";
import { CenterDialog } from "../../../components/ui/SidePanel";
import { replyLabel } from "../../../data/companyData";
import { type Opportunity } from "../../../data/opportunityDetails";
import { cn } from "../../../utils/cn";

const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

// Two roles side by side. The better value in each row is marked with the signal colour.
const ROWS: { label: string; get: (o: Opportunity) => React.ReactNode; best?: (a: Opportunity, b: Opportunity) => -1 | 0 | 1 }[] = [
  { label: "Company", get: (o) => o.companyName },
  { label: "Where", get: (o) => `${o.city} · ${o.workModel}` },
  { label: "Duration", get: (o) => `${o.durationWeeks} weeks`, best: (a, b) => (a.durationWeeks === b.durationWeeks ? 0 : a.durationWeeks < b.durationWeeks ? -1 : 1) },
  { label: "Pay", get: (o) => (o.paid ? "Paid" : "Unpaid"), best: (a, b) => (a.paid === b.paid ? 0 : a.paid ? -1 : 1) },
  { label: "Hours", get: (o) => o.hours },
  { label: "Starts", get: (o) => fmt(o.startDate) },
  { label: "Closes", get: (o) => fmt(o.deadline) },
  { label: "Seats", get: (o) => `${o.seats} · ${o.applicantsCount} applied` },
  { label: "Reply time", get: (o) => replyLabel(o.companyId) ?? "Not known yet" },
  { label: "Your skills", get: (o) => o.matchDetails.strong.join(", ") || "None yet", best: (a, b) => (a.matchDetails.strong.length === b.matchDetails.strong.length ? 0 : a.matchDetails.strong.length > b.matchDetails.strong.length ? -1 : 1) },
  { label: "Missing", get: (o) => o.matchDetails.missing.join(", ") || "Nothing", best: (a, b) => (a.matchDetails.missing.length === b.matchDetails.missing.length ? 0 : a.matchDetails.missing.length < b.matchDetails.missing.length ? -1 : 1) },
];

export function CompareDialog({ items, open, onOpenChange, onOpen, onRemove }: {
  items: Opportunity[]; open: boolean; onOpenChange: (o: boolean) => void;
  onOpen: (o: Opportunity) => void; onRemove: (o: Opportunity) => void;
}) {
  const [a, b] = items;
  return (
    <CenterDialog open={open && items.length === 2} onOpenChange={onOpenChange} title="Compare roles" width="max-w-3xl">
      {a && b && (
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr>
              <th className="w-28" />
              {[a, b].map((o) => (
                <th key={o.id} className="px-3 pb-4 text-left align-top font-normal">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold leading-snug">{o.title}</span>
                    <button type="button" onClick={() => onRemove(o)} aria-label={`Remove ${o.title}`} className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:bg-quiet-hover"><X className="size-3.5" /></button>
                  </div>
                  <MatchScore score={o.matchScore} variant="pill" className="mt-2 inline-block" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map((r) => {
              const w = r.best?.(a, b) ?? 0;
              return (
                <tr key={r.label} className="border-t border-divider">
                  <th scope="row" className="py-2.5 pr-2 text-left font-normal text-muted-foreground">{r.label}</th>
                  {[a, b].map((o, i) => (
                    <td key={o.id} className={cn("px-3 py-2.5", w !== 0 && (w === -1) === (i === 0) && "font-semibold text-signal")}>{r.get(o)}</td>
                  ))}
                </tr>
              );
            })}
            <tr className="border-t border-divider">
              <td />
              {[a, b].map((o) => <td key={o.id} className="px-3 pt-4"><Button size="sm" onClick={() => onOpen(o)}>View details</Button></td>)}
            </tr>
          </tbody>
        </table>
      )}
    </CenterDialog>
  );
}
