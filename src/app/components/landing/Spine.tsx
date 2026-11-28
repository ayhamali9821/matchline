import React, { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { cn } from "../../utils/cn";

// Spine, plan B "the line never breaks" (landing page only; approved exception to rule 12).
// A centred line draws in step with scroll position, stops when the visitor stops and
// reverses when they scroll up. Native scrolling is untouched. At each section the line
// makes a node and branches left or right to that section's visual.
// Content is always readable and clickable, even before the line reaches it.

export function SpineSection({
  id, side, label, title, intro, children, visual, className, tone = "plain",
}: {
  id: string;
  /** Where the visual sits; the text takes the other side. */
  side: "left" | "right";
  label?: string;
  title: React.ReactNode;
  intro?: React.ReactNode;
  children?: React.ReactNode;
  visual: React.ReactNode;
  className?: string;
  tone?: "plain" | "muted";
}) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 60%"] });
  const draw = useTransform(scrollYProgress, [0, 1], [0, 1]);
  const node = useTransform(scrollYProgress, [0.12, 0.2], [0, 1]);
  const branch = useTransform(scrollYProgress, [0.18, 0.32], [0, 1]);

  const text = (
    <div className="flex flex-col justify-center gap-4">
      {label && <p className="text-sm font-semibold uppercase tracking-wider text-brand-accent-text">{label}</p>}
      <h2 tabIndex={-1} className="max-w-[18ch] text-3xl font-bold leading-tight text-foreground lg:text-4xl">{title}</h2>
      {intro && <p className="max-w-prose text-lg text-muted-foreground">{intro}</p>}
      {children}
    </div>
  );

  return (
    <section
      ref={ref}
      id={id}
      className={cn("relative scroll-mt-20 py-20 lg:py-28", tone === "muted" && "bg-quiet-hover/60", className)}
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 lg:grid-cols-[1fr_4rem_1fr] lg:gap-0 lg:px-10">
        <div className={cn(side === "left" ? "lg:order-3" : "lg:order-1")}>{text}</div>

        {/* Spine column: track, drawn line, node and branch */}
        <div aria-hidden="true" className="relative hidden lg:order-2 lg:block">
          <div className="absolute inset-y-[-5rem] left-1/2 w-px -translate-x-1/2 bg-divider lg:inset-y-[-7rem]" />
          <motion.div
            className="absolute inset-y-[-5rem] left-1/2 w-0.5 origin-top -translate-x-1/2 bg-brand-accent lg:inset-y-[-7rem]"
            style={reduce ? undefined : { scaleY: draw }}
          />
          <motion.span
            className="absolute left-1/2 top-24 size-3.5 -translate-x-1/2 rounded-full border-2 border-brand-accent bg-background"
            style={reduce ? undefined : { scale: node }}
          />
          <motion.span
            className={cn(
              "absolute top-[6.4rem] h-0.5 w-8 bg-brand-accent",
              side === "left" ? "right-1/2 origin-right" : "left-1/2 origin-left"
            )}
            style={reduce ? undefined : { scaleX: branch }}
          />
        </div>

        <div className={cn("flex items-center", side === "left" ? "lg:order-1 lg:pr-6" : "lg:order-3 lg:pl-6")}>
          <div className="w-full">{visual}</div>
        </div>
      </div>
    </section>
  );
}
