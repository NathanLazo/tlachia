"use client";

import { Plus, Tag } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { DataPagination, DataTable, DataToolbar, EmptyState } from "~/components/data-view/data-view";
import { useUrlState } from "~/components/data-view/use-url-state";
import { PageHeader } from "~/components/shell/page-header";
import { Button } from "~/components/ui/button";
import { useRouter } from "~/i18n/navigation";
import { unwrapEnvelope } from "~/lib/envelope";
import { TRACE_STAGES } from "~/lib/trace/stages";
import { api } from "~/trpc/react";
import { useAnimalColumns } from "./animals-columns";
import { CreateAnimalDialog } from "./create-animal-dialog";

const ANCHOR = ["PENDING", "ANCHORED", "FAILED"] as const;

export function AnimalsPage() {
  const t = useTranslations("Animals");
  const tc = useTranslations("Common");
  const tt = useTranslations("Trace");
  const router = useRouter();
  const search = useSearchParams();
  const [creating, setCreating] = useState(search.get("new") === "1");
  const url = useUrlState(["q", "stage", "anchor"] as const);
  const columns = useAnimalColumns();

  const stage = TRACE_STAGES.find((s) => s === url.values.stage);
  const anchor = ANCHOR.find((s) => s === url.values.anchor);
  const query = api.animals.list.useQuery(
    { page: url.page, pageSize: url.pageSize, q: url.values.q, stage, anchor },
    { placeholderData: (p) => p },
  );
  const env = unwrapEnvelope(query);
  const data = env.status === "success" ? env.data : undefined;
  const filtered = Boolean(url.values.q || stage || anchor);

  return (
    <div className="flex flex-col">
      <PageHeader title={t("title")} srOnly />
      <DataToolbar
        search={url.values.q ?? ""}
        onSearch={(q) => url.set("q", q)}
        placeholder={t("search")}
        filters={[
          { key: "stage", label: t("filters.stage"), value: stage, onChange: (v) => url.set("stage", v), options: TRACE_STAGES.map((s) => ({ value: s, label: tt(`stages.${s}`) })) },
          { key: "anchor", label: t("filters.anchor"), value: anchor, onChange: (v) => url.set("anchor", v), options: ANCHOR.map((s) => ({ value: s, label: tt(`anchor.${s}`) })) },
        ]}
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus /> {t("actions.create")}
          </Button>
        }
      />
      <DataTable
        columns={columns}
        rows={data?.items}
        rowKey={(r) => r.id}
        status={env.status}
        refetching={query.isFetching && !query.isPending}
        onRetry={() => void query.refetch()}
        onRowClick={(r) => router.push(`/animals/${r.id}`)}
        errorTitle={env.status === "error" ? tc(`errors.codes.${env.code}`) : ""}
        empty={
          filtered ? (
            <EmptyState title={t("emptyFiltered.title")} description={t("emptyFiltered.description")} />
          ) : (
            <EmptyState icon={<Tag />} title={t("empty.title")} description={t("empty.description")} action={<Button variant="primary" size="sm" onClick={() => setCreating(true)}><Plus />{t("actions.create")}</Button>} />
          )
        }
      />
      {data && data.total > 0 && (
        <DataPagination page={url.page} pageSize={url.pageSize} total={data.total} onPage={url.setPage} onPageSize={url.setPageSize} />
      )}
      <CreateAnimalDialog
        open={creating}
        onOpenChange={setCreating}
        onCreated={(id) => router.push(`/animals/${id}`)}
      />
    </div>
  );
}

