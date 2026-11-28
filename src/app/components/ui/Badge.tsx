import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";
import { labelChildren } from "../../utils/statusLabels";

// Status badges: calm U1 style, 3px radius, colours from the five status families only (E1, E2, A4).
// Prefer the meaning-named variants (status-*); the colour-named ones are kept as aliases.
const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-chip border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 gap-1 [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        neutral:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        "status-neutral": "border-transparent bg-status-neutral-bg text-status-neutral",
        "status-waiting": "border-transparent bg-status-waiting-bg text-status-waiting",
        "status-progress": "border-transparent bg-status-progress-bg text-status-progress",
        "status-positive": "border-transparent bg-status-positive-bg text-status-positive",
        "status-negative": "border-transparent bg-status-negative-bg text-status-negative",
        success:
          "border-transparent bg-status-positive-bg text-status-positive",
        danger:
          "border-transparent bg-status-negative-bg text-status-negative",
        warning:
          "border-transparent bg-status-waiting-bg text-status-waiting",
        info:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        blue:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        purple:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        training:
          "border-transparent bg-status-positive-bg text-status-positive",
        secondary:
          "border-transparent bg-status-neutral-bg text-status-neutral",
        destructive:
          "border-transparent bg-status-negative-bg text-status-negative",
        outline:
          "border-transparent bg-status-neutral-bg text-status-neutral",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({
  className,
  variant,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(className, badgeVariants({ variant }))}
      {...props}
    >
      {labelChildren(children)}
    </Comp>
  );
}

export { Badge, badgeVariants };
