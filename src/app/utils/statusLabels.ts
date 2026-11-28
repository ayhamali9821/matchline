import type React from "react";

// Display names for statuses (plan section 3, "Status wording"; guideline E3).
// Data values stay as they are so filters and logic are unchanged; only the text shown changes.
const STATUS_LABELS: Record<string, string> = {
  "Pending Review": "Pending",
  "Pending Admin Review": "Under admin review",
};

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

/** Maps plain-string children through statusLabel; other children pass through. */
export function labelChildren(children: React.ReactNode): React.ReactNode {
  return typeof children === "string" ? statusLabel(children) : children;
}
