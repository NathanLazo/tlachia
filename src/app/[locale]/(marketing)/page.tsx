import { setRequestLocale } from "next-intl/server";
import { ChainSection } from "~/components/landing/chain-section";
import { ContactSection } from "~/components/landing/contact-section";
import { Hero } from "~/components/landing/hero";
import { ModulesSection } from "~/components/landing/modules-section";
import { SiteFooter } from "~/components/landing/site-footer";
import { SiteHeader } from "~/components/landing/site-header";
import { VerifySection } from "~/components/landing/verify-section";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <ModulesSection />
        <ChainSection />
        <VerifySection />
        <ContactSection />
      </main>
      <SiteFooter />
    </>
  );
}
