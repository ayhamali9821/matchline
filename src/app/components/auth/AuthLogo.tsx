import React, { useSyncExternalStore } from "react";
import { Link } from "react-router";
import { sceneCurves, skylineClock } from "./SkylineScene";

// Large Matchline logo above the login form. Its ring rises and glows with the scene's sun and
// its line draws with the scene's beams, on the same clock. Reduced motion: the scene clock
// never runs, so the logo stays on its finished frame.
export function AuthLogo() {
  const t = useSyncExternalStore(skylineClock.subscribe, skylineClock.get, skylineClock.get);
  const { sun, beam, fade } = sceneCurves(t);
  const glow = sun * fade;
  const draw = 0.3 + 0.7 * beam * fade;
  return (
    <Link to="/" aria-label="Matchline home" className="auth-logo mb-6 inline-flex items-center gap-3 text-foreground">
      <svg viewBox="0 0 32 32" aria-hidden="true" className="auth-logo-mark overflow-visible">
        <circle cx="23.5" cy="8.5" r="9" fill="var(--signal)" opacity={0.25 * glow} />
        <line x1="10.8" y1="21.2" x2="20.35" y2="11.65" stroke="var(--signal)" strokeWidth="2.5" strokeLinecap="round" pathLength={100} strokeDasharray={`${draw * 100} 100`} />
        <circle cx="8" cy="24" r="4" fill="currentColor" />
        <circle cx="23.5" cy={8.5 + (1 - sun) * 2} r="4.5" fill="none" stroke="currentColor" strokeWidth="2.5" opacity={0.5 + 0.5 * sun} />
      </svg>
      <span className="auth-logo-word font-bold tracking-tight">Matchline</span>
    </Link>
  );
}
