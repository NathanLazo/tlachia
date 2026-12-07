import { setRequestLocale } from "next-intl/server";
import { api, HydrateClient } from "~/trpc/server";
import { OrganizationView } from "./_components/organization-view";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  void api.organization.mine.prefetch();
  return (
    <HydrateClient>
      <OrganizationView />
    </HydrateClient>
  );
}
