import "server-only";
import { Prisma } from "@prisma/client";
import { addDays, toDateKey } from "~/lib/date-key";
import { TRACE_STAGES, type TraceStage } from "~/lib/trace/stages";
import type { Viewer } from "~/server/auth/viewer";
import type { DbOrTx } from "~/server/db";
import { animalReadScope, eventReadScope } from "./access";
import { eventSelect, serializeEvent } from "./serializers";

export const OVERVIEW_DAYS = 30;

/** Each block is computed in isolation; a failing block becomes null instead of failing the dashboard. */
async function safeBlock<T>(name: string, fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch (error: unknown) {
    console.error(`[trace.overview.${name}]`, error instanceof Error ? error.name : typeof error);
    return null;
  }
}

export async function getOverview(db: DbOrTx, viewer: Viewer) {
  const since = addDays(new Date(), -(OVERVIEW_DAYS - 1));
  since.setUTCHours(0, 0, 0, 0);
  const animalScope = animalReadScope(viewer);
  const eventScope = eventReadScope(viewer);

  const [herd, activity, anchoring, recent] = await Promise.all([
    safeBlock("herd", async () => {
      const groups = await db.animal.groupBy({ by: ["stage"], where: animalScope, _count: { _all: true } });
      const byStage = Object.fromEntries(TRACE_STAGES.map((s) => [s, 0])) as Record<TraceStage, number>;
      for (const g of groups) byStage[g.stage as TraceStage] = g._count._all;
      const inCustody = await db.animal.count({ where: { custodianOrgId: viewer.organizationId } });
      const total = Object.values(byStage).reduce((a, b) => a + b, 0);
      return { total, inCustody, byStage };
    }),
    safeBlock("activity", async () => {
      // Scope for raw SQL: the viewer's own organization (regulators: all).
      const orgFilter =
        viewer.organizationKind === "REGULATOR"
          ? Prisma.empty
          : Prisma.sql`AND "organizationId" = ${viewer.organizationId}`;
      const rows = await db.$queryRaw<{ day: Date; events: bigint; flagged: bigint }[]>`
        SELECT date_trunc('day', "occurredAt") AS day,
               count(*) AS events,
               count(*) FILTER (WHERE cardinality(flags) > 0) AS flagged
        FROM "TraceEvent"
        WHERE "occurredAt" >= ${since} ${orgFilter}
        GROUP BY 1 ORDER BY 1`;
      const map = new Map(rows.map((r) => [toDateKey(r.day), r]));
      const series = Array.from({ length: OVERVIEW_DAYS }, (_, i) => {
        const day = toDateKey(addDays(since, i));
        const r = map.get(day);
        return { day, events: Number(r?.events ?? 0), flagged: Number(r?.flagged ?? 0) };
      });
      const events = series.reduce((a, s) => a + s.events, 0);
      const flagged = series.reduce((a, s) => a + s.flagged, 0);
      return { series, events, flagged };
    }),
    safeBlock("anchoring", async () => {
      const groups = await db.traceEvent.groupBy({ by: ["anchorStatus"], where: eventScope, _count: { _all: true } });
      const count = (s: string) => groups.find((g) => g.anchorStatus === s)?._count._all ?? 0;
      const anchored = count("ANCHORED");
      const total = groups.reduce((a, g) => a + g._count._all, 0);
      return { anchored, pending: count("PENDING"), failed: count("FAILED"), total, ratio: total ? anchored / total : 0 };
    }),
    safeBlock("recent", async () => {
      const rows = await db.traceEvent.findMany({
        where: eventScope,
        orderBy: { createdAt: "desc" },
        take: 8,
        select: eventSelect,
      });
      return rows.map(serializeEvent);
    }),
  ]);

  return { periodDays: OVERVIEW_DAYS, herd, activity, anchoring, recent };
}
