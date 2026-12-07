import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { api, HydrateClient } from "~/trpc/server";
import { PublicTrace } from "./_components/public-trace";

export const metadata: Metadata = { robots: { index: false } };

export default async function TracePage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  setRequestLocale(locale);
  const decoded = decodeURIComponent(code);
  void api.public.trace.prefetch({ code: decoded });
  return (
    <HydrateClient>
      <PublicTrace code={decoded} />
    </HydrateClient>
  );
}
