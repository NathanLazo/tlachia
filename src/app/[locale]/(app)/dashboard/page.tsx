import { setRequestLocale } from "next-intl/server";
import { api, HydrateClient } from "~/trpc/server";
import { DashboardView } from "./_components/dashboard-view";

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  void api.overview.analytics.prefetch();
  return (
    <HydrateClient>
      <DashboardView />
    </HydrateClient>
  );
}
