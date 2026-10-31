import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Prominent violet shimmer button for primary generation actions.
export function ShimmerButton({ className, children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <Button
      {...props}
      className={cn(
        "generation-button group relative inline-flex h-auto items-center justify-center gap-2 overflow-hidden rounded-xl px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition-all",
        "bg-gradient-primary hover:brightness-110 active:scale-[0.98]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
        className,
      )}
    >
      <span
        aria-hidden
        className="button-shimmer pointer-events-none absolute inset-0"
      />
      <span className="relative flex items-center gap-2">{children}</span>
    </Button>
  );
}
