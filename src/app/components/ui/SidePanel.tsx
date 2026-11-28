import React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../utils/cn";

// Right-hand details panel used across the portals. On tablet and up it floats 16px from
// the screen edge and is only as tall as its content (no empty space under short content);
// long content scrolls inside it. On phones it fills the screen.
export function SidePanel({ open, onOpenChange, title, subtitle, leading, footer, children, width = "max-w-lg" }: {
  open: boolean; onOpenChange: (o: boolean) => void;
  title: React.ReactNode; subtitle?: React.ReactNode; leading?: React.ReactNode;
  footer?: React.ReactNode; children: React.ReactNode; width?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-card text-card-foreground shadow-soft",
            "sm:inset-y-auto sm:right-4 sm:top-1/2 sm:-translate-y-1/2 sm:max-h-[calc(100dvh-2rem)] sm:rounded-lg sm:border sm:border-card-border",
            "data-[state=open]:animate-in data-[state=open]:slide-in-from-right data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right motion-reduce:animate-none",
            width
          )}
        >
          <div className="flex items-start gap-3 border-b border-divider p-5">
            {leading}
            <div className="min-w-0 flex-1">
              <DialogPrimitive.Title className="text-xl font-semibold leading-snug">{title}</DialogPrimitive.Title>
              {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
            </div>
            <DialogPrimitive.Close className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-quiet-hover hover:text-foreground" aria-label="Close">
              <X className="size-4" />
            </DialogPrimitive.Close>
          </div>
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5">{children}</div>
          {footer && <div className="flex flex-wrap gap-2 border-t border-divider p-4">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Centred confirm / info dialog, sized to its content. */
export function CenterDialog({ open, onOpenChange, title, children, footer, width = "max-w-md" }: {
  open: boolean; onOpenChange: (o: boolean) => void; title: React.ReactNode;
  children?: React.ReactNode; footer?: React.ReactNode; width?: string;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <DialogPrimitive.Content aria-describedby={undefined} className={cn("fixed left-1/2 top-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-lg border border-card-border bg-card shadow-soft", width)}>
          <div className="flex items-start justify-between gap-3 p-5 pb-0">
            <DialogPrimitive.Title className="text-lg font-semibold">{title}</DialogPrimitive.Title>
            <DialogPrimitive.Close className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-quiet-hover hover:text-foreground" aria-label="Close"><X className="size-4" /></DialogPrimitive.Close>
          </div>
          {children && <div className="min-h-0 overflow-y-auto p-5 pt-3 text-sm">{children}</div>}
          {footer && <div className="flex justify-end gap-2 p-5 pt-0">{footer}</div>}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
