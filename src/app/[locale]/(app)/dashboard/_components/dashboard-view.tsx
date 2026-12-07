"use client";

import { Plus, Tag } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { ActivityChart } from "~/components/charts/activity-chart";
import { EmptyState } from "~/components/data-view/data-view";
import { PageHeader } from "~/components/shell/page-header";
import { AnchorBadge } from "~/components/trace/anchor-badge";
import { STAGE_COLOR } from "~/lib/trace/stage-colors";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardBody, CardHeader } from "~/components/ui/card";
import { Link } from "~/i18n/navigation";
import { unwrapEnvelope } from "~/lib/envelope";
import { JOURNEY_STAGES } from "~/lib/trace/stages";
import { api } from "~/trpc/react";
import Loading from "../loading";
import { InfoHint, KpiStrip } from "./kpi-strip";

export function DashboardView() {
  const t = useTranslations("Overview");
  const tc = useTranslations("Common");
  const ts = useTranslations("Trace");
  const f = useFormatter();
  const query = api.overview.analytics.useQuery(undefined, { placeholderData: (p) => p });
  const env = unwrapEnvelope(query);

  if (env.status === "pending") return <Loading />;
  if (env.status === "error")
    return (
      <div className="p-6">
        <Alert title={tc(`errors.codes.${env.code}`)} action={<Button size="sm" onClick={() => void query.refetch()}>{tc("actions.retry")}</Button>} />
      </div>
    );

  const { herd, activity, anchoring, recent } = env.data;
  const pct = (n: number) => f.number(n, { style: "percent", maximumFractionDigits: 1 });

  return (
    <div className="grid gap-6 p-4 sm:p-6">
      <PageHeader
        title={t("title")}
        description={t("description", { days: env.data.periodDays })}
        actions={
          <Button asChild variant="primary">
            <Link href="/animals?new=1">
              <Plus /> {t("cta")}
            </Link>
          </Button>
        }
      />

      <KpiStrip
        items={[
          ...(herd ? [
            { key: "custody", label: t("kpis.custody"), value: f.number(herd.inCustody), detail: t("kpis.custodyDetail", { total: herd.total }), hint: t("hints.custody") },
          ] : []),
          ...(activity ? [
            { key: "events", label: t("kpis.events"), value: f.number(activity.events), hint: t("hints.events") },
            { key: "flagged", label: t("kpis.flagged"), value: f.number(activity.flagged), tone: activity.flagged > 0 ? ("warning" as const) : ("default" as const), detail: activity.events ? pct(activity.flagged / activity.events) : undefined, hint: t("hints.flagged") },
          ] : []),
          ...(anchoring ? [
            { key: "anchored", label: t("kpis.anchored"), value: pct(anchoring.ratio), tone: anchoring.failed > 0 ? ("negative" as const) : ("positive" as const), detail: t("kpis.anchoredDetail", { pending: anchoring.pending, failed: anchoring.failed }), hint: t("hints.anchored") },
          ] : []),
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {activity && (
          <Card className="lg:col-span-2">
            <CardHeader title={<span className="flex items-center gap-1.5">{t("activity.title")}<InfoHint hint={t("hints.activity")} /></span>} description={t("activity.description")} />
            <CardBody>
              {activity.events === 0 ? <EmptyState title={t("activity.empty")} /> : <ActivityChart data={activity.series} />}
            </CardBody>
          </Card>
        )}
        {herd && (
          <Card>
            <CardHeader title={<span className="flex items-center gap-1.5">{t("herd.title")}<InfoHint hint={t("hints.herd")} /></span>} />
            <CardBody className="grid gap-2.5">
              {[...JOURNEY_STAGES, "SOLD" as const].map((s) => {
                const n = herd.byStage[s];
                const w = herd.total ? (n / herd.total) * 100 : 0;
                return (
                  <div key={s} className="grid gap-1">
                    <div className="flex justify-between text-xs">
                      <span>{ts(`stages.${s}`)}</span>
                      <span className="tabular text-muted-foreground">{n}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${w}%`, background: STAGE_COLOR[s] }} />
                    </div>
                  </div>
                );
              })}
            </CardBody>
          </Card>
        )}
      </div>

      {recent && (
        <Card>
          <CardHeader title={t("recent.title")} action={<Button asChild variant="ghost" size="sm"><Link href="/events">{t("recent.all")}</Link></Button>} />
          <CardBody className="p-0 pt-2">
            {recent.length === 0 ? (
              <div className="p-4">
                <EmptyState icon={<Tag />} title={t("recent.empty")} action={<Button asChild size="sm" variant="primary"><Link href="/animals?new=1">{t("cta")}</Link></Button>} />
              </div>
            ) : (
              <ul className="divide-y border-t">
                {recent.map((e) => (
                  <li key={e.id}>
                    <Link href={`/animals/${e.animalId}`} className="flex items-center gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-accent/50">
                      <span className="size-1.5 shrink-0 rounded-full" style={{ background: STAGE_COLOR[e.stage] }} />
                      <span className="min-w-0 flex-1 truncate">
                        {ts(`forms.${e.type}.title`)} <span className="font-mono text-xs text-muted-foreground">{e.earTag}</span>
                      </span>
                      <span className="hidden text-xs text-muted-foreground sm:inline">{e.organizationName}</span>
                      <AnchorBadge status={e.anchorStatus} />
                      <time className="tabular w-20 text-right text-[11px] text-muted-foreground" dateTime={e.occurredAt}>
                        {f.relativeTime(new Date(e.occurredAt))}
                      </time>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
