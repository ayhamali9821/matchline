import React from "react";
import { cn } from "../../utils/cn";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50 disabled:pointer-events-none",
        {
          "bg-primary text-primary-foreground hover:bg-primary-hover disabled:bg-disabled-bg disabled:text-muted-foreground": variant === "primary",
          "border border-secondary-border bg-transparent text-foreground hover:border-secondary-border-hover": variant === "secondary",
          "border border-secondary-border bg-transparent text-foreground hover:border-secondary-border-hover": variant === "outline",
          "bg-transparent text-muted-foreground hover:bg-quiet-hover hover:text-foreground": variant === "ghost",
          "border border-transparent bg-danger-tint text-danger hover:border-danger": variant === "danger",
          "h-8 px-3 text-sm": size === "sm",
          "h-10 px-4 py-2": size === "md",
          "h-12 px-6 text-lg": size === "lg",
        },
        className
      )}
      {...props}
    />
  );
}
