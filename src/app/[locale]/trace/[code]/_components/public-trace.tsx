"use client";

import { MapPin, Package } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useMemo } from "react";
import { Logo } from "~/components/brand/logo";
import { ChainVerifier } from "~/components/trace/chain-verifier";
import { EventTimeline } from "~/components/trace/event-timeline";
import { JourneyRail } from "~/components/trace/journey-rail";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Link } from "~/i18n/navigation";
import { unwrapEnvelope } from "~/lib/envelope";
import { api } from "~/trpc/react";
import Loading from "../loading";

export function PublicTrace({ code }: { code: string }) {
  const t = useTranslations("PublicTrace");
  const tt = useTranslations("Trace");
  const tc = useTranslations("Common");
  const f = useFormatter();
  const q = api.public.trace.useQuery({ code });
  const env = unwrapEnvelope(q);
  const events = q.data?.result?.events;
  const hashes = useMemo(() => (events ? events.map((e) => e.hash) : []), [events]);

  return (
    <div className="min-h-svh">
      <header className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
        <Link href="/"><Logo /></Link>
        <Button asChild variant="ghost" size="sm"><Link href="/scan">{t("scanAnother")}</Link></Button>
      </header>

      {env.status === "pending" ? (
        <Loading />
      ) : env.status === "error" ? (
        <div className="mx-auto max-w-3xl px-6 py-16">
          <Alert title={env.code === "NOT_FOUND" ? t("notFound", { code }) : tc(`errors.codes.${env.code}`)} />
        </div>
      ) : (
        <main className="mx-auto grid max-w-3xl gap-8 px-6 pb-24">
          <section className="grid gap-4 pt-6">
            <p className="font-mono text-xs text-primary">{t("eyebrow")}</p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
              {env.data.package ? tt(`options.cut.${env.data.package.cut}`) : `${env.data.animal.breed}`}
            </h1>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5"><MapPin className="size-4" />{env.data.animal.origin.name}{env.data.animal.origin.state ? `, ${env.data.animal.origin.state}` : ""}</span>
              <span className="font-mono">{env.data.animal.earTag}</span>
              {env.data.package && (
                <span className="inline-flex items-center gap-1.5">
                  <Package className="size-4" />
                  {f.number(Number(env.data.package.weightKg), { maximumFractionDigits: 3 })} kg · {t("expires", { date: f.dateTime(new Date(`${env.data.package.expiresAt}T12:00:00Z`), { dateStyle: "medium" }) })}
                </span>
              )}
            </div>
          </section>

          <Card><CardBody className="pt-5"><JourneyRail stage={env.data.animal.stage} /></CardBody></Card>

          <Card>
            <CardBody>
              <ChainVerifier tagHash={env.data.animal.tagHash} chainHead={env.data.animal.chainHead} hashes={hashes} assetAddress={env.data.animal.assetAddress} />
            </CardBody>
          </Card>

          <section className="grid gap-4">
            <h2 className="text-lg font-semibold tracking-tight">{t("history", { count: env.data.events.length })}</h2>
            <EventTimeline events={env.data.events.map((e) => ({ key: String(e.index), ...e }))} />
          </section>
          <p className="text-xs text-muted-foreground">{t("privacy")}</p>
        </main>
      )}
    </div>
  );
}
