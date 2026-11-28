import React from "react";
import { Bookmark, BookmarkCheck, CheckCircle2, Clock } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Badge } from "../../../components/ui/Badge";
import { MatchScore } from "../../../components/ui/MatchScore";
import { SkillChips } from "../../../components/ui/SkillChip";
import { InitialsAvatar } from "../../../components/ui/InitialsAvatar";
import { getCompanyById } from "../../../data/companyData";
import { daysLeft, postedLabel, type Opportunity } from "../../../data/opportunityDetails";

// Opportunity card, option D5 (plan: Opportunity card, student portal).
export function OpportunityCard({
  opp, saved, applied, onSave, onOpen,
}: {
  opp: Opportunity; saved: boolean; applied: boolean;
  onSave: () => void; onOpen: (trigger: HTMLElement) => void;
}) {
  const logo = getCompanyById(opp.companyId)?.logo;
  const left = daysLeft(opp);
  const dateLabel = left >= 0 && left <= 7 ? `Closes in ${left} day${left === 1 ? "" : "s"}` : postedLabel(opp.postedAt);
  return (
    <article className="flex h-full flex-col gap-3 rounded-lg border border-card-border bg-card p-4 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 gap-3">
          <InitialsAvatar name={opp.companyName} src={logo} kind="company" size="sm" className="size-10" />
          <div className="min-w-0">
            <h3 className="font-semibold leading-snug">{opp.title}</h3>
            <p className="text-sm text-muted-foreground">{opp.companyName} · {opp.city}</p>
          </div>
        </div>
        <MatchScore score={opp.matchScore} variant="pill" />
      </div>
      <p className="text-sm text-muted-foreground">
        {opp.matchDetails.missing.length ? `Missing: ${opp.matchDetails.missing.join(", ")}` : "All required skills match"}
      </p>
      <SkillChips matched={opp.matchDetails.strong} missing={opp.matchDetails.missing} />
      <div className="mt-auto flex items-center justify-between gap-2 pt-1">
        {applied ? (
          <Badge variant="status-neutral"><CheckCircle2 />Applied</Badge>
        ) : (
          <Badge variant="status-neutral"><Clock />{dateLabel}</Badge>
        )}
        <span className="flex items-center gap-1">
          <Button
            variant="quiet"
            size="sm"
            onClick={onSave}
            aria-pressed={saved}
            aria-label={saved ? `Remove ${opp.title} from saved` : `Save ${opp.title}`}
            title={saved ? "Saved" : "Save"}
          >
            {saved ? <BookmarkCheck className="size-4" /> : <Bookmark className="size-4" />}
          </Button>
          <Button size="sm" onClick={(e) => onOpen(e.currentTarget)}>View details</Button>
        </span>
      </div>
    </article>
  );
}
