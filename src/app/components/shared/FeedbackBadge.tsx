import type React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "../ui/utils";
import { labelChildren } from "../../utils/statusLabels";

export const feedbackBadgeStyles = {
  interview: "border-transparent bg-status-progress-bg text-status-progress",
  training: "border-transparent bg-status-positive-bg text-status-positive",
  private: "border-transparent bg-status-neutral-bg text-status-neutral",
  public: "border-transparent bg-status-neutral-bg text-status-neutral",
  published: "border-transparent bg-status-positive-bg text-status-positive",
  pending: "border-transparent bg-status-waiting-bg text-status-waiting",
  rejected: "border-transparent bg-status-negative-bg text-status-negative",
  neutral: "border-transparent bg-status-neutral-bg text-status-neutral",
  strength: "border-transparent bg-status-positive-bg text-status-positive",
  areas: "border-transparent bg-status-waiting-bg text-status-waiting",
} as const;

export type FeedbackBadgeTone = keyof typeof feedbackBadgeStyles;

export const feedbackSectionLabelStyles = {
  strengths: "text-status-positive",
  areas: "text-status-waiting",
} as const;

export const feedbackSelectableChipStyles = {
  strengthSelected: "border-transparent bg-status-positive-bg text-status-positive",
  strengthIdle: "border-[var(--border-main)] hover:border-secondary-border-hover",
  areasSelected: "border-transparent bg-status-waiting-bg text-status-waiting",
  areasIdle: "border-[var(--border-main)] hover:border-secondary-border-hover",
} as const;

export function getFeedbackCategoryTone(category: string): FeedbackBadgeTone {
  if (category.toLowerCase().includes("interview")) return "interview";
  if (category.toLowerCase().includes("training")) return "training";
  return category.trim() ? "interview" : "neutral";
}

export function getFeedbackStatusTone(status: string): FeedbackBadgeTone {
  const normalized = status.toLowerCase();
  if (normalized.includes("not published")) return "neutral";
  if (normalized.includes("pending") || normalized.includes("awaiting") || normalized.includes("required") || normalized === "flagged") return "pending";
  if (normalized.includes("reject")) return "rejected";
  if (normalized.includes("publish") || normalized.includes("approv") || normalized.includes("sent") || normalized.includes("submitted") || normalized.includes("verified") || normalized.includes("completed") || normalized.includes("accepted")) return "published";
  if (normalized === "private") return "private";
  if (normalized === "public") return "public";
  return "neutral";
}

export function getFeedbackVisibilityTone(visibility: string): FeedbackBadgeTone {
  if (visibility.toLowerCase() === "private") return "private";
  if (visibility.toLowerCase() === "public") return "public";
  return "neutral";
}

type FeedbackBadgeProps = React.ComponentProps<"span"> & {
  tone: FeedbackBadgeTone;
  icon?: LucideIcon;
};

export function FeedbackBadge({ tone, icon: Icon, className, children, ...props }: FeedbackBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-chip border px-2 py-0.5 text-xs font-medium",
        feedbackBadgeStyles[tone],
        className,
      )}
      {...props}
    >
      {Icon && <Icon className="size-3 shrink-0" aria-hidden="true" />}
      {labelChildren(children)}
    </span>
  );
}
