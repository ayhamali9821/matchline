import React from "react";
import { Plus } from "lucide-react";
import { cn } from "../../utils/cn";

// Skill chips, option K5 (guidelines E4 to E6).
// Matched: solid signal fill. Missing: dashed border with a "+" icon.
// The difference never relies on colour alone: fill vs dashed outline, plus the icon and the label.

interface SkillChipProps {
  skill: string;
  matched: boolean;
  className?: string;
}

export function SkillChip({ skill, matched, className }: SkillChipProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-chip border px-2 py-0.5 text-xs font-medium whitespace-nowrap",
        matched
          ? "border-signal bg-signal text-on-signal"
          : "border-dashed border-input bg-transparent text-muted-foreground",
        className
      )}
    >
      {!matched && <Plus aria-hidden="true" className="size-3 shrink-0" />}
      {skill}
      {!matched && <span className="sr-only"> (missing)</span>}
    </span>
  );
}

interface SkillChipsProps {
  matched?: string[];
  missing?: string[];
  /** Chips shown before the rest collapse into "+N" (E6). */
  max?: number;
  /** While the user edits the list, nothing collapses (E6). */
  editing?: boolean;
  className?: string;
}

export function SkillChips({ matched = [], missing = [], max = 6, editing = false, className }: SkillChipsProps) {
  const [expanded, setExpanded] = React.useState(false);
  const all = [
    ...matched.map((skill) => ({ skill, matched: true })),
    ...missing.map((skill) => ({ skill, matched: false })),
  ];
  const collapse = !editing && !expanded && all.length > max;
  const shown = collapse ? all.slice(0, max) : all;
  const hidden = all.length - shown.length;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {shown.map(({ skill, matched: m }) => (
        <SkillChip key={`${m ? "m" : "x"}-${skill}`} skill={skill} matched={m} />
      ))}
      {collapse && (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          aria-label={`Show ${hidden} more skills`}
          className="inline-flex items-center rounded-chip bg-status-neutral-bg px-2 py-0.5 text-xs font-medium text-status-neutral tabular-nums hover:bg-quiet-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          +{hidden}
        </button>
      )}
    </div>
  );
}
