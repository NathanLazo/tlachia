"use client";

import { motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { JOURNEY_STAGES, stageIndex, type TraceStage } from "~/lib/trace/stages";
import { cn } from "~/lib/cn";
import { STAGE_COLOR } from "~/lib/trace/stage-colors";

/** Six stage nodes joined by a line that fills up to the current stage. */
export function JourneyRail({ stage, className }: { stage: TraceStage; className?: string }) {
  const t = useTranslations("Trace.stages");
  const reduce = useReducedMotion();
  const current = Math.min(stageIndex(stage), JOURNEY_STAGES.length - 1);
  const done = stage === "SOLD";
  const progress = done ? 1 : current / (JOURNEY_STAGES.length - 1);

  return (
    <ol className={cn("relative grid grid-cols-6 gap-0", className)} aria-label={t(stage)}>
      <span aria-hidden className="absolute top-[7px] right-[8.33%] left-[8.33%] h-px bg-border" />
      <motion.span
        aria-hidden
        className="absolute top-[7px] left-[8.33%] h-px origin-left bg-primary"
        style={{ width: "83.34%" }}
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: progress }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      />
      {JOURNEY_STAGES.map((s, i) => {
        const state = done || i < current ? "done" : i === current ? "current" : "todo";
        return (
          <li key={s} className="relative grid justify-items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
            <span
              className={cn(
                "relative z-10 grid size-[15px] place-items-center rounded-full bg-canvas transition-colors",
                state === "todo" && "shadow-[inset_0_0_0_1px_var(--border)]",
              )}
              style={state !== "todo" ? { boxShadow: `inset 0 0 0 1.5px ${STAGE_COLOR[s]}` } : undefined}
            >
              {state !== "todo" && <span className="size-[7px] rounded-full" style={{ background: STAGE_COLOR[s] }} />}
              {state === "current" && !reduce && (
                <span className="absolute inset-0 animate-ping rounded-full opacity-40" style={{ boxShadow: `0 0 0 2px ${STAGE_COLOR[s]}` }} />
              )}
            </span>
            <span className={cn("text-center text-[11px] leading-tight", state === "todo" ? "text-muted-foreground/60" : "text-foreground")}>{t(s)}</span>
          </li>
        );
      })}
    </ol>
  );
}
