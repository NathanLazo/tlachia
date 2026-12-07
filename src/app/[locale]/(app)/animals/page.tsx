import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { AnimalsPage } from "./_components/animals-page";
import Loading from "./loading";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <Suspense fallback={<Loading />}>
      <AnimalsPage />
    </Suspense>
  );
}
