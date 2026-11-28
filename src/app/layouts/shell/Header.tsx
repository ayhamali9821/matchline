import React, { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { LogoMark } from "./Logo";
import { flushSync } from "react-dom";
import { motion, useReducedMotion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../components/shared/ThemeContext";
import { BellButton } from "./Notifications";
import { HeaderSearch } from "./HeaderSearch";
import type { SummaryItem } from "../../data/headerSummaries";

type UserType = "Student" | "Company" | "Admin";

// ── Theme switch: the new theme spreads from the toggle icon (plan: Motion) ──
function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce) {
      toggleTheme();
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    const next = isDark ? "light" : "dark";
    // Element colour transitions would run inside the new snapshot; switch them off for the swap.
    document.documentElement.classList.add("theme-switching");
    const t = doc.startViewTransition(() => {
      flushSync(() => toggleTheme());
      document.documentElement.classList.toggle("dark", next === "dark");
    }) as { ready: Promise<void>; finished?: Promise<void> };
    (t.finished ?? t.ready).finally(() => document.documentElement.classList.remove("theme-switching"));
    t.ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 420, easing: "cubic-bezier(.16,1,.3,1)", pseudoElement: "::view-transition-new(root)" }
      );
    });
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-quiet-hover hover:text-foreground"
    >
      {isDark ? <Sun className="size-5" aria-hidden="true" /> : <Moon className="size-5" aria-hidden="true" />}
    </button>
  );
}

// ── Line in the header gaps with a small heartbeat (H2, P1) ─────────────────
const GAP = 16;
const Y = 12;
const BEAT = "M-18 0 L-12 0 L-9 -2.5 L-6 0 L-3 0 L-2 2 L0 -9 L2 5 L4 0 L8 0 L11 -3 L14 0 L18 0";
const SPEED = 520; // px per second along the visible lines

function HeaderLine({
  boxRef, titleRef, summaryRef, actionsRef, replayKey,
}: {
  boxRef: React.RefObject<HTMLDivElement>; titleRef: React.RefObject<HTMLElement>;
  summaryRef: React.RefObject<HTMLElement>; actionsRef: React.RefObject<HTMLElement>; replayKey: string;
}) {
  const reduce = useReducedMotion();
  const [segs, setSegs] = useState<[number, number][]>([]);
  useLayoutEffect(() => {
    const measure = () => {
      const box = boxRef.current, t = titleRef.current, a = actionsRef.current;
      if (!box || !t || !a || window.innerWidth < 1024) return setSegs([]);
      const o = box.getBoundingClientRect().left;
      const tr = t.getBoundingClientRect().right - o + GAP;
      const al = a.getBoundingClientRect().left - o - GAP;
      const sm = summaryRef.current?.getBoundingClientRect();
      const out: [number, number][] = sm && sm.width > 0
        ? [[tr, sm.left - o - GAP], [sm.right - o + GAP, al]]
        : [[tr, al]];
      setSegs(out.filter(([x1, x2]) => x2 - x1 > 24));
    };
    measure();
    document.fonts?.ready.then(measure);
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [boxRef, titleRef, summaryRef, actionsRef, replayKey]);

  if (!segs.length) return null;
  // The beat runs along each visible line, leaves it, and starts again right at the
  // beginning of the next one (no time spent behind the summary).
  const xs: number[] = [];
  const lens: number[] = [];
  segs.forEach(([x1, x2]) => { xs.push(x1 - 20, x2 + 20); lens.push(x2 - x1 + 40); });
  const total = lens.reduce((a, b) => a + b, 0);
  const times: number[] = [];
  let acc = 0;
  lens.forEach((l) => { times.push(acc / total); acc += l; times.push(acc / total); });
  const clipId = `hdr-clip-${replayKey.length}`;
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-visible" width="100%" height={Y * 2}>
      <defs>
        <clipPath id={clipId}>
          {segs.map(([x1, x2]) => <rect key={x1} x={x1} y={-4} width={x2 - x1} height={Y * 2 + 8} />)}
        </clipPath>
      </defs>
      {segs.map(([x1, x2]) => <line key={x1} x1={x1} x2={x2} y1={Y} y2={Y} stroke="var(--divider)" strokeWidth="1" />)}
      {!reduce && (
        <g clipPath={`url(#${clipId})`}>
          <motion.g
            key={replayKey}
            initial={{ x: xs[0] }}
            animate={{ x: xs }}
            transition={{ duration: total / SPEED, times, ease: "linear", delay: 0.2 }}
          >
            <path d={BEAT} transform={`translate(0 ${Y})`} fill="none" stroke="var(--signal)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
          </motion.g>
        </g>
      )}
    </svg>
  );
}

// ── Header: title left, live summary centred, search and theme right ───────
export function PortalHeader({
  pageTitle, summary, userType, bellRef, bellOpen, onBellToggle, unreadCount, showBell, accountSlot,
}: {
  pageTitle: string; summary: SummaryItem[]; userType: UserType;
  bellRef: React.RefObject<HTMLButtonElement>; bellOpen: boolean; onBellToggle: () => void; unreadCount: number;
  showBell: boolean; accountSlot?: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLAnchorElement>(null);
  const homeHref = `/${userType.toLowerCase()}/dashboard`;
  const summaryRef = useRef<HTMLParagraphElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const summaryText = summary.map((s) => `${s.value} ${s.label}`).join(" · ");

  // Rendered twice (centred on large screens, own line on small ones); only the
  // large-screen copy is measured for the header line.
  const summaryEl = (measured: boolean) => summary.length > 0 && (
    <p ref={measured ? summaryRef : undefined} className="flex flex-wrap items-center gap-y-1 text-sm text-muted-foreground">
      {summary.map((s, i) => (
        <span key={s.label} className={i ? "border-l border-divider px-3" : "pr-3"}>
          <b className="font-semibold tabular-nums text-foreground">{s.value}</b> {s.label}
        </span>
      ))}
    </p>
  );

  return (
    <header className="px-4 pt-5 pb-2 sm:px-6 md:pl-3 lg:pr-8">
      <div ref={boxRef} className="relative flex items-center justify-between gap-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:gap-8">
        <HeaderLine boxRef={boxRef} titleRef={titleRef as React.RefObject<HTMLElement>} summaryRef={summaryRef} actionsRef={actionsRef} replayKey={pageTitle + summaryText} />
        <Link ref={titleRef} to={homeHref} aria-label="Matchline home" className="relative flex w-fit items-center gap-2 text-foreground">
          <LogoMark size={28} />
          <span className="text-xl font-bold tracking-tight">Matchline</span>
        </Link>
        <div className="relative hidden lg:block">{summaryEl(true)}</div>
        <div ref={actionsRef} className="relative flex items-center justify-end gap-1 lg:justify-self-end">
          <div className="mr-1 hidden md:block"><HeaderSearch userType={userType} /></div>
          {showBell && <BellButton bellRef={bellRef} bellOpen={bellOpen} onBellToggle={onBellToggle} unreadCount={unreadCount} />}
          <ThemeToggle />
          {accountSlot}
        </div>
      </div>
      {/* Small screens (S1): the summary moves to its own line under the brand */}
      {summary.length > 0 && <div className="mt-2 lg:hidden">{summaryEl(false)}</div>}
    </header>
  );
}
