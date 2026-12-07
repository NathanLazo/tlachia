import { setRequestLocale } from "next-intl/server";
import { api, HydrateClient } from "~/trpc/server";
import { AnimalDetail } from "./_components/animal-detail";

export default async function AnimalPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  void api.animals.byId.prefetch({ id });
  void api.animals.events.prefetch({ id });
  return (
    <HydrateClient>
      <AnimalDetail id={id} />
    </HydrateClient>
  );
}
