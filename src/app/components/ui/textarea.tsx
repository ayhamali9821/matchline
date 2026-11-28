import * as React from "react";

import { cn } from "./utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "resize-none border-input placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-invalid:border-danger flex field-sizing-content min-h-16 w-full rounded-control border bg-card text-foreground px-3 py-2 text-base transition-[border-color] outline-none disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-muted-foreground md:text-sm",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
