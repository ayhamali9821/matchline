import React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "../../utils/cn";

// Buttons follow option S3 in plan/REDESIGN_PLAN.md (guidelines H1 to H6).
// "outline" is kept as an alias of "secondary" and "ghost" as an alias of "quiet",
// so existing pages keep working while they move to the new names.
type Variant = "primary" | "secondary" | "quiet" | "danger" | "outline" | "ghost";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "lg";
  /** Shows a spinner before the label after 300ms; the label stays visible (H6). */
  loading?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary: "bg-primary text-primary-foreground hover:bg-primary-hover",
  secondary: "border border-secondary-border bg-transparent text-foreground hover:border-secondary-border-hover",
  outline: "border border-secondary-border bg-transparent text-foreground hover:border-secondary-border-hover",
  quiet: "bg-transparent text-muted-foreground hover:bg-quiet-hover hover:text-foreground",
  ghost: "bg-transparent text-muted-foreground hover:bg-quiet-hover hover:text-foreground",
  danger: "border border-transparent bg-danger-tint text-danger hover:border-danger",
};

const sizeClasses = {
  sm: "h-8 px-3 text-sm gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-6 text-base gap-2",
};

function useDelayedFlag(on: boolean, delayMs = 300) {
  const [shown, setShown] = React.useState(false);
  React.useEffect(() => {
    if (!on) {
      setShown(false);
      return;
    }
    const id = window.setTimeout(() => setShown(true), delayMs);
    return () => window.clearTimeout(id);
  }, [on, delayMs]);
  return shown;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  ...props
}, ref) {
  const showSpinner = useDelayedFlag(loading);
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex items-center justify-center rounded-md font-medium whitespace-nowrap",
        "transition-[background-color,border-color,color] duration-[var(--dur-m2-hover)] ease-m2",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        variantClasses[variant],
        sizeClasses[size],
        // Disabled: grey background with muted text, for every variant
        "disabled:cursor-not-allowed disabled:border-transparent disabled:bg-disabled-bg disabled:text-muted-foreground",
        className
      )}
      {...props}
    >
      {showSpinner && (
        <Loader2 aria-hidden="true" className="size-4 shrink-0 motion-safe:animate-spin" />
      )}
      {children}
    </button>
  );
});
