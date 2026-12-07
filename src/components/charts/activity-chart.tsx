"use client";

import { motion, useReducedMotion } from "motion/react";
import { useFormatter } from "next-intl";
import { useId, useMemo, useState } from "react";

type Point = { day: string; events: number; flagged: number };

/** Dependency-free bar+area chart. Bars: events; dots: flagged events. */
export function ActivityChart({ data, height = 160 }: { data: readonly Point[]; height?: number }) {
  const f = useFormatter();
  const reduce = useReducedMotion();
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const max = useMemo(() => Math.max(1, ...data.map((d) => d.events)), [data]);
  const w = 100 / Math.max(1, data.length);
  const active = hover !== null ? data[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="h-40 w-full overflow-visible" role="img" aria-label="activity">
        <defs>
          <linearGradient id={`${id}-g`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" stopOpacity="0.9" />
            <stop offset="1" stopColor="var(--primary)" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1="0" x2="100" y1={height * g} y2={height * g} stroke="var(--border)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        ))}
        {data.map((d, i) => {
          const h = (d.events / max) * (height - 8);
          return (
            <g key={d.day} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={i * w} y={0} width={w} height={height} fill="transparent" />
              <motion.rect
                x={i * w + w * 0.18}
                width={w * 0.64}
                rx={0.6}
                fill={`url(#${id}-g)`}
                opacity={hover === null || hover === i ? 1 : 0.45}
                initial={reduce ? false : { y: height, height: 0 }}
                animate={{ y: height - h, height: h }}
                transition={{ delay: i * 0.012, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
              />
              {d.flagged > 0 && <circle cx={i * w + w / 2} cy={height - h - 5} r={1.1} fill="var(--warning)" />}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex justify-between font-mono text-[10px] text-muted-foreground">
        <span>{data[0] && f.dateTime(new Date(`${data[0].day}T12:00:00Z`), { day: "numeric", month: "short" })}</span>
        <span className="tabular">
          {active ? `${f.dateTime(new Date(`${active.day}T12:00:00Z`), { day: "numeric", month: "short" })} · ${active.events}${active.flagged ? ` · ⚠ ${active.flagged}` : ""}` : ""}
        </span>
        <span>{data.at(-1) && f.dateTime(new Date(`${data.at(-1)!.day}T12:00:00Z`), { day: "numeric", month: "short" })}</span>
      </div>
    </div>
  );
}
