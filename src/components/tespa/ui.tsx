import type { ReactNode, ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/voxnova/MotionSystem";

export function Panel({ title, icon, children, className, action }: { title: string; icon?: ReactNode; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <Reveal><section className={cn("glass-card p-5 sm:p-6", className)} aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          {icon && <span className="grid h-8 w-8 place-items-center rounded-lg bg-secondary text-primary">{icon}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section></Reveal>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" | "danger" };
export function Btn({ variant = "outline", className, ...p }: BtnProps) {
  const v = {
    primary: "bg-gradient-primary text-primary-foreground shadow-glow hover:opacity-95",
    outline: "border bg-card hover:bg-secondary",
    ghost: "hover:bg-secondary text-muted-foreground hover:text-foreground",
    danger: "border border-destructive/40 text-destructive hover:bg-destructive/10",
  }[variant];
  return (
    <Button variant="ghost"
      {...p}
      className={cn(
        "inline-flex h-auto items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
        v,
        className,
      )}
    />
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border bg-background/60 p-3">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 font-display text-sm font-semibold">{value}</div>
    </div>
  );
}
