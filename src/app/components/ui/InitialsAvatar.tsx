import React from "react";
import { cn } from "../../utils/cn";

// Avatar and logo fallback (guideline A6): initials on neutral grey, never a gradient.
// People are circles; companies are squares with a 4px radius.
// When an image is given but fails to load, the initials are shown instead.

interface InitialsAvatarProps {
  name: string;
  src?: string;
  kind?: "person" | "company";
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-12 text-base",
  lg: "size-20 text-2xl",
};

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function InitialsAvatar({ name, src, kind = "person", size = "md", className }: InitialsAvatarProps) {
  const [failed, setFailed] = React.useState(false);
  const showImage = Boolean(src) && !failed;
  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-muted font-semibold text-foreground select-none",
        kind === "person" ? "rounded-full" : "rounded-control",
        SIZES[size],
        className
      )}
    >
      {showImage ? (
        <img src={src} alt={name} className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true">{initialsOf(name)}</span>
      )}
      {!showImage && <span className="sr-only">{name}</span>}
    </div>
  );
}
