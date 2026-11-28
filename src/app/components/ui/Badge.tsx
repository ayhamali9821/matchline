import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "./utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2.5 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 gap-1 [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-border bg-transparent text-foreground",
        neutral:
          "border-border bg-transparent text-foreground",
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
          "border-border bg-transparent text-foreground",
        destructive:
          "border-transparent bg-status-negative-bg text-status-negative",
        outline:
          "border-border bg-transparent text-foreground",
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
  ...props
}: React.ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(className, badgeVariants({ variant }))}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
