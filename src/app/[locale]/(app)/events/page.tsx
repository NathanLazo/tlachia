import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import Loading from "./loading";
import { EventsPage } from "./_components/events-page";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <Suspense fallback={<Loading />}>
      <EventsPage />
    </Suspense>
  );
}
