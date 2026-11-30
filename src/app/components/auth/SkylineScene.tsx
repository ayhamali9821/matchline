import React, { useEffect, useRef, useState } from "react";
import type { AuthRole } from "./AuthShell";

// Login scene, owner's pick "Skyline": skills rise as towers of a city at dusk (two depth
// layers), a ring rises behind them like a sun, beams join the three tallest towers to it,
// the camera pushes in and a line of copy lands. 10-second loop with a soft fade.
// Pauses when the tab is hidden; reduced motion shows the finished frame.

const W = 560, H = 760, BASE = 560, LOOP = 10;
const SUN_X = W / 2;

const ROLE: Record<AuthRole, { towers: [string, string, string]; line: string }> = {
  student: { towers: ["React", "TypeScript", "Teamwork"], line: "Your skills get you in." },
  company: { towers: ["Required skills", "Behaviour", "Interests"], line: "See who fits, not who has a CV." },
  admin: { towers: ["Verified", "Moderated", "Logged"], line: "Every decision has a record." },
};

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
// Shared clock so the form's logo moves in time with the scene (owner's pick, animation 3).
let clock = 7.2; const listeners = new Set<() => void>();
export const skylineClock = { get: () => clock, subscribe: (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; } };
const publish = (t: number) => { clock = t; listeners.forEach((f) => f()); };
export const sceneCurves = (t: number) => ({ sun: out(seg(t, 2.4, 4.4)), beam: out(seg(t, 4.3, 5.6)), fade: 1 - seg(t, 9.2, LOOP) });
const out = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
const inOut = (x: number) => { x = clamp(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

// Precomputed city: back layer (far, darker) and front layer
const back = Array.from({ length: 30 }, (_, i) => ({ x: -420 + i * 46, w: 43, h: 60 + rnd(i * 3 + 1) * 150 }));
const front = Array.from({ length: 22 }, (_, i) => ({ x: -500 + i * 72, w: 62, h: 40 + rnd(i * 7 + 4) * 130 }));
const towers = [{ x: 132, h: 230 }, { x: 263, h: 140 }, { x: 384, h: 210 }];
const stars = Array.from({ length: 120 }, (_, i) => ({ x: -400 + rnd(i) * (W + 800), y: rnd(i + 90) * 330, r: 0.4 + rnd(i + 7) * 1.2, p: rnd(i + 3) * 6 }));

export function SkylineScene({ role }: { role: AuthRole }) {
  const [t, setT] = useState(7.2);
  const raf = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let start = performance.now();
    let paused = 0;
    const tick = (now: number) => { const v = ((now - start) / 1000) % LOOP; setT(v); publish(v); raf.current = requestAnimationFrame(tick); };
    const vis = () => {
      if (document.hidden) { cancelAnimationFrame(raf.current); paused = performance.now(); }
      else { start += performance.now() - paused; raf.current = requestAnimationFrame(tick); }
    };
    raf.current = requestAnimationFrame(tick);
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf.current); document.removeEventListener("visibilitychange", vis); };
  }, []);

  const cfg = ROLE[role];
  const rise = inOut(seg(t, 0.3, 2.8));
  const sun = out(seg(t, 2.4, 4.4));
  const beam = out(seg(t, 4.3, 5.6));
  const push = inOut(seg(t, 5.8, 7.8));
  const words = seg(t, 6.4, 7.4);
  const fade = 1 - seg(t, 9.2, LOOP) + (t < 0.4 ? 0 : 0);
  const sunY = BASE - 90 - sun * 150;

  return (
    <svg viewBox={`0 250 ${W} ${H - 250}`} preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute inset-x-0 bottom-0 h-[60%] w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#0B0C0F" />
          <stop offset="0.7" stopColor="#121A21" />
          <stop offset="1" stopColor="#16222B" />
        </linearGradient>
        <radialGradient id="glow"><stop offset="0" stopColor="var(--signal)" stopOpacity="0.35" /><stop offset="1" stopColor="var(--signal)" stopOpacity="0" /></radialGradient>
        <linearGradient id="beam" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="var(--signal)" stopOpacity="0" /><stop offset="1" stopColor="var(--signal)" stopOpacity="0.9" /></linearGradient>
        <linearGradient id="tower" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--signal)" /><stop offset="1" stopColor="var(--signal)" stopOpacity="0.35" /></linearGradient>
      </defs>
      <g opacity={fade} style={{ transformOrigin: `${SUN_X}px ${BASE - 200}px`, transform: `scale(${1 + push * 0.08})` }}>
        {stars.map((s, i) => <circle key={i} cx={s.x} cy={250 + s.y * 0.6} r={s.r} fill="#F4F4F5" opacity={0.12 + 0.3 * Math.abs(Math.sin(t * 1.4 + s.p))} />)}
        {/* sun ring and its glow */}
        <circle cx={SUN_X} cy={sunY} r={150} fill="url(#glow)" opacity={sun} />
        <circle cx={SUN_X} cy={sunY} r={52} fill="none" stroke="#F4F4F5" strokeWidth={16} opacity={sun} />
        {/* far layer, slower parallax */}
        <g transform={`translate(${-push * 24} 0)`}>
          {back.map((b, i) => <rect key={i} x={b.x} y={BASE - b.h * 0.8 * rise} width={b.w} height={b.h * 0.8 * rise} fill="#151A20" />)}
        </g>
        {/* near layer with lit windows */}
        {front.map((b, i) => {
          const h = b.h * rise;
          return (
            <g key={i}>
              <rect x={b.x} y={BASE - h} width={b.w} height={h} fill="#1C252D" />
              {Array.from({ length: Math.floor(h / 22) }, (_, k) => rnd(i * 31 + k) > 0.62 && (
                <rect key={k} x={b.x + 8 + (k % 2) * (b.w / 2 - 6)} y={BASE - h + 10 + k * 22} width={6} height={8} fill="#E6CC98" opacity={0.25 + 0.35 * Math.abs(Math.sin(t * 0.7 + k + i))} />
              ))}
            </g>
          );
        })}
        {/* the three skill towers and their beams */}
        {towers.map((tw, i) => {
          const h = tw.h * rise;
          const lit = beam > 0;
          return (
            <g key={i}>
              <rect x={tw.x} y={BASE - h} width={34} height={h} fill={lit ? "url(#tower)" : "#22303A"} />
              <line x1={tw.x + 17} y1={BASE - h} x2={SUN_X} y2={sunY + 52} stroke="url(#beam)" strokeWidth={3} pathLength={100} strokeDasharray={`${beam * 100} 100`} />
              <text x={tw.x + 17} y={BASE - h - 12} textAnchor="middle" fontSize={13} fill="var(--signal)" opacity={rise} fontFamily="Instrument Sans, system-ui, sans-serif">{cfg.towers[i]}</text>
            </g>
          );
        })}
        {/* ground and street lights */}
        <rect x={-600} y={BASE} width={W + 1200} height={H - BASE} fill="#0A0B0D" />
        {Array.from({ length: 60 }, (_, i) => <rect key={i} x={-500 + i * 26} y={BASE + 9} width={14} height={2} fill="var(--signal)" opacity={0.18 * rise} />)}
      </g>
      <text x={SUN_X} y={H - 110} textAnchor="middle" fontSize={30} fontWeight={700} fill="#F4F4F5" opacity={fade * words}
        style={{ transform: `translateY(${(1 - out(words)) * 12}px)` }} fontFamily="Fraunces, Georgia, serif">{cfg.line}</text>
    </svg>
  );
}
