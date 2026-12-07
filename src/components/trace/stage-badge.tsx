"use client";

import { useTranslations } from "next-intl";
import type { TraceStage } from "~/lib/trace/stages";
import { cn } from "~/lib/cn";
import { STAGE_COLOR } from "~/lib/trace/stage-colors";

export function StageBadge({ stage, className }: { stage: TraceStage; className?: string }) {
  const t = useTranslations("Trace.stages");
  return (
    <span
      className={cn("inline-flex h-5 items-center gap-1.5 rounded-full px-2 text-[11px] font-medium", className)}
      style={{ color: STAGE_COLOR[stage], background: `color-mix(in oklch, ${STAGE_COLOR[stage]} 13%, transparent)` }}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {t(stage)}
    </span>
  );
}
