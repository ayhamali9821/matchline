import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

// Landing intro, scenario 1 "Horizon" (plan: Landing page). Shot by shot:
// 0.0s empty ink screen · 0.3s a thin horizon line draws left to right · 1.2s tick marks
// appear along it · 1.8s skill names rise from below · 2.6s the ring (the opportunity)
// descends and the line rises to meet it, forming the Matchline mark · 3.2s the mark
// shrinks into the navbar and the page appears.
// Any click, scroll or key skips to the end. Plays once per visit. Reduced motion: never shown.

const SEEN_KEY = "matchline-intro-seen";
const EASE = [0.22, 1, 0.36, 1] as const; // M3, landing only
const FLY_EASE = [0.65, 0, 0.35, 1] as const; // gentle in-out for the hand-over to the page
const SKILLS = [
  { t: "React", x: 220 }, { t: "SQL", x: 330 }, { t: "Teamwork", x: 455 },
  { t: "Python", x: 585 }, { t: "Figma", x: 690 }, { t: "Communication", x: 800 },
];
const TICKS = Array.from({ length: 11 }, (_, i) => 150 + i * 70);

// Mark geometry in a 1000 x 600 stage (same proportions as LogoMark, option A)
const DOT = { x: 430, y: 400, r: 30 };
const RING = { x: 590, y: 240, r: 34, w: 19 };

export function shouldPlayIntro() {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try { return sessionStorage.getItem(SEEN_KEY) !== "1"; } catch { return true; }
}

export function HorizonIntro({ onDone, targetId }: { onDone: () => void; targetId: string }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<"play" | "fly" | "gone">("play");
  const [fly, setFly] = useState({ x: 0, y: 0, scale: 0.12 });
  const markRef = useRef<SVGGElement>(null);
  const short = typeof window !== "undefined" && window.innerWidth < 768;
  const k = short ? 0.65 : 1; // shorter cut on mobile
  const t = (s: number) => s * k;

  const finish = useCallback(() => {
    try { sessionStorage.setItem(SEEN_KEY, "1"); } catch { /* storage blocked */ }
    setPhase("gone");
    onDone();
  }, [onDone]);

  const startFly = useCallback(() => {
    const target = document.getElementById(targetId)?.getBoundingClientRect();
    const mark = markRef.current?.getBoundingClientRect();
    if (target && mark) {
      const scale = target.width / mark.width;
      setFly({
        x: target.left + target.width / 2 - (mark.left + mark.width / 2),
        y: target.top + target.height / 2 - (mark.top + mark.height / 2),
        scale,
      });
    }
    setPhase("fly");
  }, [targetId]);

  useEffect(() => {
    if (reduce) { finish(); return; }
    const a = window.setTimeout(startFly, t(3.6) * 1000); // short hold on the finished mark
    const skip = () => finish();
    window.addEventListener("wheel", skip, { passive: true, once: true });
    window.addEventListener("touchmove", skip, { passive: true, once: true });
    window.addEventListener("keydown", skip, { once: true });
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.clearTimeout(a);
      window.removeEventListener("wheel", skip);
      window.removeEventListener("touchmove", skip);
      window.removeEventListener("keydown", skip);
      document.documentElement.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AnimatePresence>
      {phase !== "gone" && (
        <motion.div
          key="intro"
          // The intro always uses the dark palette: an ink screen in both themes.
          className="dark fixed inset-0 z-[200] cursor-pointer"
          onClick={finish}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.5, ease: "easeOut" } }}
          aria-hidden="true"
        >
          <motion.div
            className="absolute inset-0 bg-background"
            animate={{ opacity: phase === "fly" ? 0 : 1 }}
            transition={{ duration: 1.0, delay: phase === "fly" ? 0.2 : 0, ease: FLY_EASE }}
          />
          <svg viewBox="0 0 1000 600" className="absolute inset-0 m-auto size-full max-h-[80vh] max-w-[120vh]" preserveAspectRatio="xMidYMid meet">
            {/* Horizon line with ticks and rising skills; fades as the camera pulls back */}
            <motion.g animate={{ opacity: phase === "fly" ? 0 : 1 }} transition={{ duration: 0.5, ease: "easeOut" }}>
              <motion.line
                x1={110} x2={890} y1={DOT.y} y2={DOT.y}
                stroke="var(--divider)" strokeWidth={2} strokeLinecap="round"
                initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
                transition={{ delay: t(0.3), duration: t(0.9), ease: EASE }}
              />
              {TICKS.map((x, i) => (
                <motion.line key={x} x1={x} x2={x} y1={DOT.y} y2={DOT.y + 10} stroke="var(--muted-foreground)" strokeWidth={1.5}
                  initial={{ opacity: 0 }} animate={{ opacity: 0.7 }}
                  transition={{ delay: t(1.2 + i * 0.035), duration: t(0.2) }} />
              ))}
              {SKILLS.map((s, i) => (
                <motion.text key={s.t} x={s.x} textAnchor="middle" fontSize={18} fill="var(--muted-foreground)" className="font-sans"
                  initial={{ opacity: 0, y: DOT.y + 60 }}
                  animate={{ opacity: [0, 1, 1], y: DOT.y - 40 - (i % 3) * 34 }}
                  transition={{ delay: t(1.8 + i * 0.06), duration: t(0.7), ease: EASE }}>
                  {s.t}
                </motion.text>
              ))}
            </motion.g>

            {/* The mark forms: dot on the horizon, the line rises to the descending ring */}
            <motion.g
              ref={markRef}
              className="[transform-box:fill-box] [transform-origin:center]"
              animate={phase === "fly" ? { x: fly.x, y: fly.y, scale: fly.scale } : { x: 0, y: 0, scale: 1 }}
              transition={{ duration: 1.1, ease: FLY_EASE }}
              onAnimationComplete={() => { if (phase === "fly") finish(); }}
            >
              <motion.line
                x1={DOT.x + DOT.r * 0.7} y1={DOT.y - DOT.r * 0.7} x2={RING.x - RING.r * 0.7} y2={RING.y + RING.r * 0.7}
                stroke="var(--signal)" strokeWidth={19} strokeLinecap="round"
                initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 1 }}
                transition={{ delay: t(2.75), duration: t(0.45), ease: EASE }}
              />
              <motion.circle cx={DOT.x} cy={DOT.y} r={DOT.r} fill="var(--foreground)"
                initial={{ scale: 0 }} animate={{ scale: 1 }} className="[transform-box:fill-box] [transform-origin:center]"
                transition={{ delay: t(2.45), duration: t(0.3), ease: EASE }} />
              <motion.circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="var(--foreground)" strokeWidth={RING.w}
                initial={{ y: -420, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                transition={{ delay: t(2.45), duration: t(0.62), ease: EASE }} />
            </motion.g>
          </svg>
          <motion.p
            className="absolute inset-x-0 bottom-10 text-center text-xs text-muted-foreground"
            initial={{ opacity: 0 }} animate={{ opacity: phase === "fly" ? 0 : 0.8 }} transition={{ delay: 0.8 }}
          >
            Click or scroll to skip
          </motion.p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
