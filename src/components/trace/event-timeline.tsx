"use client";

import { motion, useReducedMotion } from "motion/react";
import { useFormatter, useTranslations } from "next-intl";
import { getDefinition } from "~/lib/trace/forms";
import type { TraceStage } from "~/lib/trace/stages";
import { AnchorBadge, type AnchorStatus } from "./anchor-badge";
import { FlagList } from "./flag-list";
import { HashChip } from "./hash-chip";
import { PayloadView } from "./payload-view";
import { STAGE_COLOR } from "~/lib/trace/stage-colors";

export type TimelineEvent = {
  key: string;
  index: number;
  type: string;
  stage: TraceStage;
  occurredAt: string;
  organizationName: string;
  recordedByName?: string;
  payload: Record<string, unknown>;
  flags: readonly string[];
  hash: string;
  anchorStatus: AnchorStatus;
  explorerUrl?: string | null;
};

export function EventTimeline({ events }: { events: readonly TimelineEvent[] }) {
  const t = useTranslations("Trace");
  const f = useFormatter();
  const reduce = useReducedMotion();

  return (
    <ol className="relative grid gap-0">
      {events.map((e, i) => {
        const def = getDefinition(e.type);
        const color = STAGE_COLOR[e.stage];
        return (
          <motion.li
            key={e.key}
            initial={reduce ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 10) * 0.035, duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }}
            className="relative grid grid-cols-[20px_1fr] gap-3 pb-5 last:pb-0"
          >
            <span aria-hidden className="absolute top-5 bottom-0 left-[9.5px] w-px bg-border last-of-type:hidden" />
            <span className="relative z-10 mt-1 grid size-5 place-items-center rounded-full bg-canvas" style={{ boxShadow: `inset 0 0 0 1.5px ${color}` }}>
              <span className="size-2 rounded-full" style={{ background: def?.milestone ? color : "transparent", boxShadow: def?.milestone ? undefined : `inset 0 0 0 1.5px ${color}` }} />
            </span>
            <div className="grid min-w-0 gap-2">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <p className="text-[13px] font-medium">
                  {t(`forms.${e.type}.title`)}
                  <span className="ml-2 font-mono text-[11px] font-normal text-muted-foreground">#{e.index}</span>
                </p>
                <time dateTime={e.occurredAt} className="tabular text-[11px] text-muted-foreground">
                  {f.dateTime(new Date(e.occurredAt), { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </div>
              <p className="text-xs text-muted-foreground">
                {e.organizationName}
                {e.recordedByName ? ` · ${e.recordedByName}` : ""}
              </p>
              <PayloadView type={e.type} payload={e.payload} />
              <FlagList flags={e.flags} />
              <div className="flex flex-wrap items-center gap-1.5">
                <HashChip value={e.hash} label="sha256" />
                <AnchorBadge status={e.anchorStatus} href={e.explorerUrl} />
              </div>
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
