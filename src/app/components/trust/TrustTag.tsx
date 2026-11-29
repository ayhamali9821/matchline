import React from "react";
import { BadgeCheck, GraduationCap, TrendingDown, User } from "lucide-react";
import { cn } from "../../utils/cn";
import type { StudentSkill } from "../../data/skillTrust";
import { trustOf } from "../../data/skillTrust";

// Who stands behind a skill level (plan V2 ground rule 6). Shown next to every technical skill
// on the student profile, in search results and in the company's candidate view.
export function TrustTag({ skill, className }: { skill: StudentSkill; className?: string }) {
  const t = trustOf(skill);
  const base = "inline-flex items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-0.5 text-xs font-medium";
  if (t === "training") return <span className={cn(base, "bg-status-positive-bg text-status-positive", className)}><GraduationCap className="size-3.5" aria-hidden="true" />Verified in training</span>;
  if (t === "verified") return <span className={cn(base, "bg-signal-tint text-signal", className)}><BadgeCheck className="size-3.5" aria-hidden="true" />Verified by {skill.verifiedBy} compan{skill.verifiedBy === 1 ? "y" : "ies"}</span>;
  if (t === "lowered") return <span className={cn(base, "bg-status-waiting-bg text-status-waiting", className)}><TrendingDown className="size-3.5" aria-hidden="true" />You: {skill.self} · Companies: {skill.verified}</span>;
  return <span className={cn(base, "bg-muted text-muted-foreground", className)}><User className="size-3.5" aria-hidden="true" />Self-rated</span>;
}
