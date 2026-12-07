"use client";

import { Activity } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";
import { DataPagination, DataTable, DataToolbar, EmptyState, type Column } from "~/components/data-view/data-view";
import { useUrlState } from "~/components/data-view/use-url-state";
import { PageHeader } from "~/components/shell/page-header";
import { AnchorBadge } from "~/components/trace/anchor-badge";
import { FlagList } from "~/components/trace/flag-list";
import { HashChip } from "~/components/trace/hash-chip";
import { StageBadge } from "~/components/trace/stage-badge";
import { useRouter } from "~/i18n/navigation";
import { unwrapEnvelope } from "~/lib/envelope";
import { TRACE_MODULES } from "~/lib/trace/forms";
import { api, type RouterOutputs } from "~/trpc/react";

type Row = NonNullable<RouterOutputs["events"]["list"]["result"]>["items"][number];
const ANCHOR = ["PENDING", "ANCHORED", "FAILED"] as const;

export function EventsPage() {
  const t = useTranslations("Events");
  const tt = useTranslations("Trace");
  const tc = useTranslations("Common");
  const f = useFormatter();
  const router = useRouter();
  const url = useUrlState(["q", "module", "flagged", "anchor"] as const);
  const mod = TRACE_MODULES.find((m) => m === url.values.module);
  const anchor = ANCHOR.find((a) => a === url.values.anchor);
  const flagged = url.values.flagged === "1" ? true : undefined;

  const query = api.events.list.useQuery({ page: url.page, pageSize: url.pageSize, q: url.values.q, module: mod, anchor, flagged }, { placeholderData: (p) => p });
  const env = unwrapEnvelope(query);
  const data = env.status === "success" ? env.data : undefined;

  const columns = useMemo<Column<Row>[]>(
    () => [
      { key: "type", header: t("table.event"), role: "title", cell: (r) => tt(`forms.${r.type}.title`) },
      { key: "tag", header: t("table.animal"), role: "subtitle", cell: (r) => <span className="font-mono text-xs">{r.earTag} · #{r.index}</span> },
      { key: "stage", header: t("table.stage"), role: "badge", cell: (r) => <StageBadge stage={r.stage} /> },
      { key: "org", header: t("table.organization"), role: "field", cell: (r) => <span className="text-muted-foreground">{r.organizationName}</span> },
      { key: "flags", header: t("table.flags"), role: "field", cell: (r) => (r.flags.length ? <FlagList flags={r.flags} /> : <span className="text-muted-foreground/50">—</span>) },
      { key: "hash", header: "sha256", role: "field", cell: (r) => <HashChip value={r.hash} /> },
      { key: "anchor", header: t("table.anchor"), role: "badge", cell: (r) => <AnchorBadge status={r.anchorStatus} /> },
      { key: "at", header: t("table.occurredAt"), role: "field", align: "right", cell: (r) => <span className="text-xs text-muted-foreground">{f.dateTime(new Date(r.occurredAt), { dateStyle: "short", timeStyle: "short" })}</span> },
    ],
    [t, tt, f],
  );

  const filtered = Boolean(url.values.q || mod || anchor || flagged);

  return (
    <div className="flex flex-col">
      <PageHeader title={t("title")} srOnly />
      <DataToolbar
        search={url.values.q ?? ""}
        onSearch={(q) => url.set("q", q)}
        placeholder={t("search")}
        filters={[
          { key: "module", label: t("filters.module"), value: mod, onChange: (v) => url.set("module", v), options: TRACE_MODULES.map((m) => ({ value: m, label: tt(`modules.${m}`) })) },
          { key: "anchor", label: t("filters.anchor"), value: anchor, onChange: (v) => url.set("anchor", v), options: ANCHOR.map((a) => ({ value: a, label: tt(`anchor.${a}`) })) },
          { key: "flagged", label: t("filters.flagged"), value: flagged ? "1" : undefined, onChange: (v) => url.set("flagged", v), options: [{ value: "1", label: t("filters.flaggedOnly") }] },
        ]}
      />
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(r) => r.id}
        status={env.status}
        refetching={query.isFetching && !query.isPending}
        onRetry={() => void query.refetch()}
        onRowClick={(r) => router.push(`/animals/${r.animalId}`)}
        errorTitle={env.status === "error" ? tc(`errors.codes.${env.code}`) : ""}
        empty={filtered ? <EmptyState title={t("emptyFiltered")} /> : <EmptyState icon={<Activity />} title={t("empty.title")} description={t("empty.description")} />}
      />
      {data && data.total > 0 && <DataPagination page={url.page} pageSize={url.pageSize} total={data.total} onPage={url.setPage} onPageSize={url.setPageSize} />}
    </div>
  );
}
