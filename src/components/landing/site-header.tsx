import { getTranslations } from "next-intl/server";
import { Logo } from "~/components/brand/logo";
import { Button } from "~/components/ui/button";
import { Link } from "~/i18n/navigation";

export async function SiteHeader() {
  const t = await getTranslations("Landing.nav");
  return (
    <header className="fixed inset-x-0 top-0 z-40">
      <div className="mx-auto mt-3 flex h-12 w-[calc(100%-1.5rem)] max-w-6xl items-center justify-between rounded-2xl bg-background/55 px-4 backdrop-blur-xl hairline">
        <Link href="/" aria-label="Tlachia"><Logo /></Link>
        <nav className="hidden items-center gap-6 text-[13px] text-muted-foreground md:flex">
          <a href="#modules" className="hover:text-foreground">{t("modules")}</a>
          <a href="#chain" className="hover:text-foreground">{t("chain")}</a>
          <a href="#verify" className="hover:text-foreground">{t("verify")}</a>
          <a href="#contact" className="hover:text-foreground">{t("contact")}</a>
        </nav>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm"><Link href="/login">{t("login")}</Link></Button>
          <Button asChild variant="primary" size="sm"><Link href="/signup">{t("start")}</Link></Button>
        </div>
      </div>
    </header>
  );
}
