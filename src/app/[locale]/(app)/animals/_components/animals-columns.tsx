"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";
import type { Column } from "~/components/data-view/data-view";
import { AnchorBadge } from "~/components/trace/anchor-badge";
import { StageBadge } from "~/components/trace/stage-badge";
import type { RouterOutputs } from "~/trpc/react";

export type AnimalRow = NonNullable<RouterOutputs["animals"]["list"]["result"]>["items"][number];

export function useAnimalColumns(): Column<AnimalRow>[] {
  const t = useTranslations("Animals.table");
  const tt = useTranslations("Trace");
  const f = useFormatter();
  return useMemo<Column<AnimalRow>[]>(
    () => [
      { key: "earTag", header: t("earTag"), role: "title", cell: (r) => <span className="font-mono font-medium">{r.earTag}</span> },
      { key: "breed", header: t("breed"), role: "subtitle", cell: (r) => `${r.breed} · ${tt(`sex.${r.sex}`)}` },
      { key: "stage", header: t("stage"), role: "badge", cell: (r) => <StageBadge stage={r.stage} /> },
      { key: "custodian", header: t("custodian"), role: "field", cell: (r) => <span className="text-muted-foreground">{r.custodian.name}</span> },
      { key: "events", header: t("events"), role: "field", align: "right", cell: (r) => r.eventCount },
      { key: "anchor", header: t("anchor"), role: "badge", cell: (r) => <AnchorBadge status={r.anchorStatus} /> },
      { key: "updated", header: t("updated"), role: "field", align: "right", cell: (r) => <span className="text-xs text-muted-foreground">{f.relativeTime(new Date(r.updatedAt))}</span> },
    ],
    [t, tt, f],
  );
}
