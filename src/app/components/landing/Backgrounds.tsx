import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const EASE = [0.22, 1, 0.36, 1] as const;
const ACCENT = "var(--signal)"; // shapes use the signal colour (teal / ice blue)

// ── Hero background 1 "Horizon Live" ────────────────────────────────────────
// The intro's horizon stays behind the hero: ticks, faint skills drifting above it, and
// every few seconds one skill lights up and draws a line to a ring that descends to it.
const SKILLS = ["React", "SQL", "Teamwork", "Python", "Figma", "Communication", "Node.js", "Research", "Testing", "Git"];
const W = 1200;
const Y = 470;

export function HorizonLive() {
  const reduce = useReducedMotion();
  const spots = useMemo(() => SKILLS.map((t, i) => ({ t, x: 110 + i * 108, y: Y - 60 - (i % 3) * 46, d: 6 + (i % 4) })), []);
  const [hit, setHit] = useState(2);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setHit((h) => (h + 3) % SKILLS.length), 4600);
    return () => window.clearInterval(id);
  }, [reduce]);
  const s = spots[hit];
  const ring = { x: s.x + 110 > W - 60 ? s.x - 110 : s.x + 110, y: s.y - 62 };

  return (
    <svg aria-hidden="true" viewBox={`0 200 ${W} 360`} preserveAspectRatio="xMidYMax meet" className="pointer-events-none absolute inset-x-0 bottom-0 h-[22vh] w-full sm:h-[34vh]">
      <line x1={0} x2={W} y1={Y} y2={Y} stroke="var(--divider)" strokeWidth={1.5} />
      {Array.from({ length: 24 }, (_, i) => (
        <line key={i} x1={i * 52} x2={i * 52} y1={Y} y2={Y + 8} stroke="var(--divider)" strokeWidth={1} />
      ))}
      {spots.map((p, i) => (
        <motion.text
          key={p.t} x={p.x} y={p.y} textAnchor="middle" fontSize={15} className="font-sans"
          fill={i === hit && !reduce ? ACCENT : "var(--muted-foreground)"}
          initial={false}
          animate={reduce ? { opacity: 0.35 } : { opacity: i === hit ? 1 : 0.3, y: [0, -6, 0] }}
          transition={reduce ? undefined : { y: { duration: p.d, repeat: Infinity, ease: "easeInOut" }, opacity: { duration: 0.6 } }}
        >
          {p.t}
        </motion.text>
      ))}
      {!reduce && (
        <AnimatePresence mode="wait">
          <motion.g key={hit} initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.5 } }}>
            <motion.circle cx={ring.x} cy={ring.y} r={14} fill="none" stroke="var(--foreground)" strokeWidth={6}
              initial={{ y: -60, opacity: 0 }} animate={{ y: 0, opacity: 0.9 }} transition={{ duration: 0.9, ease: EASE, delay: 0.3 }} />
            <motion.line x1={s.x} y1={s.y + 14} x2={ring.x + (ring.x > s.x ? -10 : 10)} y2={ring.y + 10}
              stroke={ACCENT} strokeWidth={4} strokeLinecap="round"
              initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.7, ease: EASE, delay: 1.1 }} />
            <motion.circle cx={s.x} cy={s.y + 14} r={6} fill="var(--foreground)"
              initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ duration: 0.3, delay: 0.9 }}
              className="[transform-box:fill-box] [transform-origin:center]" />
          </motion.g>
        </AnimatePresence>
      )}
    </svg>
  );
}

// ── Final CTA background 2 "Constellation" ─────────────────────────────────
// Dots (students) and small rings (opportunities) across a dark sky, slowly drifting.
// Pairs connect with accent lines; when the section is in view they gather and draw the
// Matchline mark behind the button.
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export function Constellation() {
  const reduce = useReducedMotion();
  const stars = useMemo(
    () => Array.from({ length: 70 }, (_, i) => ({ x: rand(i) * 1200, y: rand(i + 99) * 560 + 20, ring: i % 4 === 0, r: 2 + rand(i + 7) * 2.5 })),
    []
  );
  // Each pair joins a student dot to its nearest opportunity ring, so lines stay short.
  const pairs = useMemo(() => {
    const rings = stars.map((s, i) => [s, i] as const).filter(([s]) => s.ring);
    return stars
      .map((s, i) => [s, i] as const)
      .filter(([s]) => !s.ring)
      .filter((_, n) => n % 4 === 0)
      .map(([s, i]) => {
        let best = rings[0][1], d = Infinity;
        for (const [r, j] of rings) { const dd = Math.hypot(r.x - s.x, r.y - s.y); if (dd < d) { d = dd; best = j; } }
        return [i, best];
      });
  }, [stars]);
  const [k, setK] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => setK((v) => (v + 1) % pairs.length), 1400);
    return () => window.clearInterval(id);
  }, [reduce, pairs.length]);

  return (
    <svg aria-hidden="true" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" className="pointer-events-none absolute inset-0 size-full">
      <motion.g
        animate={reduce ? undefined : { scale: [1, 1.04, 1] }}
        transition={reduce ? undefined : { duration: 24, repeat: Infinity, ease: "easeInOut" }}
        className="[transform-box:fill-box] [transform-origin:center]"
      >
        {stars.map((st, i) =>
          st.ring ? (
            <circle key={i} cx={st.x} cy={st.y} r={st.r + 2} fill="none" stroke="var(--muted-foreground)" strokeWidth={1.2} opacity={0.45} />
          ) : (
            <circle key={i} cx={st.x} cy={st.y} r={st.r * 0.7} fill="var(--muted-foreground)" opacity={0.4} />
          )
        )}
        {pairs.map(([a, b], i) => {
          const on = reduce ? i < 4 : (k - i + pairs.length) % pairs.length < 4;
          return (
            <motion.line key={i} x1={stars[a].x} y1={stars[a].y} x2={stars[b].x} y2={stars[b].y}
              stroke={ACCENT} strokeWidth={1.5} strokeLinecap="round"
              initial={false} animate={{ pathLength: on ? 1 : 0, opacity: on ? 0.8 : 0 }}
              transition={{ duration: 0.9, ease: EASE }} />
          );
        })}
      </motion.g>
    </svg>
  );
}
