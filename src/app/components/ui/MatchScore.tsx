import React from "react";
import { cn } from "../../utils/cn";

// Match score, option M4d (guidelines F1 to F6, A5).
// A half gauge with the percentage inside. Signal colour at 70% and above, grey below.
// Never red, no brain icon, no AI wording. Pages never restyle it.

interface MatchScoreProps {
  score: number;
  className?: string;
  /** Shows "Match score" next to the gauge. */
  showLabel?: boolean;
  size?: "sm" | "md" | "lg" | "large";
}

const SIZES = {
  sm: { w: 56, stroke: 4, text: "text-xs" },
  md: { w: 72, stroke: 5, text: "text-sm" },
  lg: { w: 112, stroke: 7, text: "text-2xl" },
};

export function MatchScore({ score, className, showLabel = true, size = "md" }: MatchScoreProps) {
  const s = SIZES[size === "large" ? "lg" : size];
  const value = Math.max(0, Math.min(100, Math.round(score)));
  const high = value >= 70;
  // Semicircle drawn in a 100 x 56 box; pathLength 100 lets the dash length equal the score.
  const r = 50 - s.stroke / 2 / (s.w / 100);
  const sw = s.stroke / (s.w / 100);
  const arc = `M ${50 - r} 52 A ${r} ${r} 0 0 1 ${50 + r} 52`;

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <div
        role="img"
        aria-label={`${value}% match`}
        className="relative shrink-0"
        style={{ width: s.w, height: s.w * 0.56 }}
      >
        <svg viewBox="0 0 100 56" className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
          <path d={arc} fill="none" stroke="var(--score-track)" strokeWidth={sw} strokeLinecap="round" pathLength={100} />
          {value > 0 && (
            <path
              d={arc}
              fill="none"
              stroke={high ? "var(--score-high)" : "var(--score-low)"}
              strokeWidth={sw}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray={`${value} 100`}
            />
          )}
        </svg>
        <span
          aria-hidden="true"
          className={cn(
            "absolute inset-x-0 bottom-0 text-center font-bold leading-none tabular-nums text-foreground",
            s.text
          )}
        >
          {value}%
        </span>
      </div>
      {showLabel && <span className="text-sm font-medium text-muted-foreground">Match score</span>}
    </div>
  );
}
