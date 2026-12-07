"use client";

import { ArrowLeft, Plus } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { EmptyState } from "~/components/data-view/data-view";
import { AnchorBadge } from "~/components/trace/anchor-badge";
import { ChainVerifier } from "~/components/trace/chain-verifier";
import { EventTimeline } from "~/components/trace/event-timeline";
import { HashChip } from "~/components/trace/hash-chip";
import { JourneyRail } from "~/components/trace/journey-rail";
import { StageBadge } from "~/components/trace/stage-badge";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardBody, CardHeader } from "~/components/ui/card";
import { Link } from "~/i18n/navigation";
import { unwrapEnvelope } from "~/lib/envelope";
import { isTerminal } from "~/lib/trace/stages";
import { api } from "~/trpc/react";
import Loading from "../loading";
import { RecordEventDialog } from "./record-event-dialog";

export function AnimalDetail({ id }: { id: string }) {
  const t = useTranslations("Animals.detail");
  const tc = useTranslations("Common");
  const tt = useTranslations("Trace");
  const f = useFormatter();
  const [recording, setRecording] = useState(false);
  const animalQ = api.animals.byId.useQuery({ id });
  const eventsQ = api.animals.events.useQuery({ id });
  const animal = unwrapEnvelope(animalQ);
  const events = unwrapEnvelope(eventsQ);

  const eventRows = eventsQ.data?.result;
  const ascHashes = useMemo(() => (eventRows ? [...eventRows].sort((a, b) => a.index - b.index).map((e) => e.hash) : []), [eventRows]);

  if (animal.status === "pending") return <Loading />;
  if (animal.status === "error")
    return (
      <div className="p-6">
        <Alert title={tc(`errors.codes.${animal.code}`)} action={<Button size="sm" asChild><Link href="/animals">{tc("actions.back")}</Link></Button>} />
      </div>
    );

  const a = animal.data;
  const canRecord = a.canWrite && !isTerminal(a.stage);
  const publicUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/trace/${a.earTag}`;

  return (
    <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="grid min-w-0 content-start gap-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-2">
            <Link href="/animals" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              <ArrowLeft className="size-3" /> {t("back")}
            </Link>
            <h1 className="flex flex-wrap items-center gap-3 text-xl font-semibold tracking-tight">
              <span className="font-mono">{a.earTag}</span>
              <StageBadge stage={a.stage} />
            </h1>
            <p className="text-[13px] text-muted-foreground">
              {a.breed} · {tt(`sex.${a.sex}`)} · {t("born", { date: f.dateTime(new Date(`${a.birthDate}T12:00:00Z`), { dateStyle: "medium" }) })}
            </p>
          </div>
          {canRecord && (
            <Button variant="primary" onClick={() => setRecording(true)}>
              <Plus /> {t("record")}
            </Button>
          )}
        </div>

        <Card>
          <CardBody className="pt-5">
            <JourneyRail stage={a.stage} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("timeline")} description={t("timelineDescription", { count: a.eventCount })} />
          <CardBody>
            {events.status === "error" ? (
              <Alert title={tc(`errors.codes.${events.code}`)} />
            ) : events.status === "pending" ? (
              <p className="text-xs text-muted-foreground">{tc("loading")}</p>
            ) : events.data.length === 0 ? (
              <EmptyState title={t("noEvents")} />
            ) : (
              <EventTimeline
                events={events.data.map((e) => ({ key: e.id, ...e, explorerUrl: e.anchorTx ? `https://explorer.solana.com/tx/${e.anchorTx}?cluster=${process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet"}` : null }))}
              />
            )}
          </CardBody>
        </Card>
      </div>

      <aside className="grid content-start gap-4">
        <Card>
          <CardHeader title={t("summary")} />
          <CardBody>
            <dl className="grid gap-2.5 text-xs">
              {[
                [t("custodian"), a.custodian.name],
                [t("origin"), a.origin.name],
                [t("registered"), f.dateTime(new Date(a.createdAt), { dateStyle: "medium" })],
                [t("events"), String(a.eventCount)],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="tabular truncate text-right font-medium">{v}</dd>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("anchor")}</dt>
                <dd><AnchorBadge status={a.anchorStatus} /></dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">{t("head")}</dt>
                <dd><HashChip value={a.chainHead} /></dd>
              </div>
            </dl>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <ChainVerifier tagHash={a.tagHash} chainHead={a.chainHead} hashes={ascHashes} />
          </CardBody>
        </Card>

        <Card>
          <CardHeader title={t("qr")} description={t("qrDescription")} />
          <CardBody className="grid justify-items-center gap-3">
            <div className="rounded-lg bg-white p-3">
              <QRCodeSVG value={publicUrl} size={148} level="M" />
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href={`/trace/${a.earTag}`} target="_blank">{t("openPublic")}</Link>
            </Button>
          </CardBody>
        </Card>

        {a.packages.length > 0 && (
          <Card>
            <CardHeader title={t("packages")} />
            <CardBody className="grid gap-2">
              {a.packages.map((p) => (
                <Link key={p.code} href={`/trace/${p.code}`} target="_blank" className="flex items-center justify-between rounded-md px-2 py-1.5 text-xs hairline hover:bg-accent">
                  <span className="font-mono">{p.code}</span>
                  <span className="text-muted-foreground">{tt(`options.cut.${p.cut}`)} · {p.weightKg} kg</span>
                </Link>
              ))}
            </CardBody>
          </Card>
        )}
      </aside>

      {canRecord && events.status === "success" && (
        <RecordEventDialog open={recording} onOpenChange={setRecording} animal={a} history={events.data} />
      )}
    </div>
  );
}
