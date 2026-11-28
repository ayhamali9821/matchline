import React from "react";
import { cn } from "../../utils/cn";

// KPI card (style A): a plain label, a large number and one line of context.
// No icon tiles and no gradients. `accent` puts a short signal bar on top for the one
// number that needs attention now.
export function KpiCard({ label, value, hint, accent, onClick, className }: {
  label: string; value: React.ReactNode; hint?: React.ReactNode; accent?: boolean;
  onClick?: () => void; className?: string;
}) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-start gap-1 overflow-hidden rounded-lg border border-card-border bg-card p-4 text-left shadow-soft",
        onClick && "transition-colors hover:border-secondary-border-hover",
        className
      )}
    >
      {accent && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-signal" />}
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-3xl font-bold leading-tight tabular-nums">{value}</span>
      {hint && <span className="text-sm text-muted-foreground">{hint}</span>}
    </Comp>
  );
}

export function KpiRow({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-4", cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>{children}</div>;
}
