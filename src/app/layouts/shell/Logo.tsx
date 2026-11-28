import React from "react";

// Matchline mark, option L4c, proportions A (owner's choice):
// a filled dot (student) lower left, an open ring (opportunity) upper right,
// joined by a short rising line in the signal colour.
export function LogoMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <line x1="10.8" y1="21.2" x2="20.35" y2="11.65" stroke="var(--signal)" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="8" cy="24" r="4" fill="var(--foreground)" />
      <circle cx="23.5" cy="8.5" r="4.5" fill="none" stroke="var(--foreground)" strokeWidth="2.5" />
    </svg>
  );
}

export function LogoWordmark({ size = 28 }: { size?: number }) {
  return (
    <span className="inline-flex items-center gap-2 text-foreground">
      <LogoMark size={size} />
      <span className="font-bold tracking-tight text-xl">Matchline</span>
    </span>
  );
}
