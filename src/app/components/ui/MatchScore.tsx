import React from "react";
import { cn } from "../../utils/cn";
import { BrainCircuit } from "lucide-react";

interface MatchScoreProps {
  score: number;
  className?: string;
  showLabel?: boolean;
}

export function MatchScore({ score, className, showLabel = true }: MatchScoreProps) {
  // A5: never red. 70% and above uses the signal (progress) colors; below 70% is neutral grey.
  // The shape becomes the M4d half gauge in stage 1.
  const colorClass =
    score >= 70
      ? "text-status-progress bg-status-progress-bg"
      : "text-status-neutral bg-status-neutral-bg";
  const borderClass = "border border-transparent";

  return (
    <div className={cn("inline-flex items-center gap-1.5", className)}>
      <div className={cn("flex items-center gap-1 px-2 py-1 rounded-md font-semibold text-sm", colorClass, borderClass)}>
        <BrainCircuit className="w-3.5 h-3.5" />
        {score}%
      </div>
      {showLabel && <span className="text-sm font-medium text-[var(--text-muted)]">Match Score</span>}
    </div>
  );
}
