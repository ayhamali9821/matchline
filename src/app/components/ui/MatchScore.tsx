import React from "react";
import { cn } from "../../utils/cn";

// Match score, option M4d (guidelines F1 to F6, A5).
// A half gauge with the percentage inside. Signal colour at 70% and above, grey below.
// Never red, no brain icon, no AI wording. Pages never restyle it.

interface MatchScoreProps {
  score: number;
  className?: string;
  /** Ignored: the "Match score" text was removed at the owner's request; kept so existing calls compile. */
  showLabel?: boolean;
  size?: "sm" | "md" | "lg" | "large";
  /** "pill": the number in a tinted block with "match" under it (cards; owner's choice). */
  variant?: "gauge" | "pill";
}

const SIZES = {
  sm: { w: 56, stroke: 4, text: "text-xs", box: "w-14 h-8" },
  md: { w: 72, stroke: 5, text: "text-sm", box: "w-18 h-10" },
  lg: { w: 112, stroke: 7, text: "text-2xl", box: "w-28 h-16" },
};

export function MatchScore({ score, className, size = "md", variant = "gauge" }: MatchScoreProps) {
  if (variant === "pill") {
    const v = Math.max(0, Math.min(100, Math.round(score)));
    const hi = v >= 70;
    return (
      <div role="img" aria-label={`${v}% match`} className={cn("shrink-0 rounded-md px-3 py-2 text-center", hi ? "bg-signal-tint" : "bg-muted", className)}>
        <div aria-hidden="true" className={cn("text-2xl font-bold leading-none tabular-nums", hi ? "text-signal" : "text-foreground")}>{v}%</div>
        <div aria-hidden="true" className="mt-1 text-xs text-muted-foreground">match</div>
      </div>
    );
  }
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
        className={cn("relative shrink-0", s.box)}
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
    </div>
  );
}
