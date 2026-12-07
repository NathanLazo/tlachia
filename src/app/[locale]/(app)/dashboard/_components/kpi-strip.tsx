"use client";

import { Info } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "~/lib/cn";

export type Kpi = { key: string; label: string; value: string; detail?: string; hint: string; tone?: "default" | "positive" | "warning" | "negative" };

const TONE = { default: "", positive: "text-success", warning: "text-warning", negative: "text-destructive" } as const;

export function InfoHint({ hint }: { hint: string }) {
  return (
    <span className="group relative inline-flex" tabIndex={0} aria-label={hint}>
      <Info className="size-3 text-muted-foreground/60" aria-hidden />
      <span role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-1.5 w-56 -translate-x-1/2 rounded-md bg-popover p-2 text-[11px] leading-snug text-popover-foreground opacity-0 shadow-lg hairline transition-opacity group-hover:opacity-100 group-focus:opacity-100">
        {hint}
      </span>
    </span>
  );
}

export function KpiStrip({ items }: { items: Kpi[] }) {
  const reduce = useReducedMotion();
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-border hairline lg:grid-cols-4">
      {items.map((k, i) => (
        <motion.div
          key={k.key}
          initial={reduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
          className="grid gap-1 bg-card p-4"
        >
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            {k.label}
            <InfoHint hint={k.hint} />
          </span>
          <span className={cn("tabular text-2xl font-semibold tracking-tight", TONE[k.tone ?? "default"])}>{k.value}</span>
          {k.detail && <span className="text-[11px] text-muted-foreground">{k.detail}</span>}
        </motion.div>
      ))}
    </div>
  );
}
