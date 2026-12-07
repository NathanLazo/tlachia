import { getTranslations } from "next-intl/server";
import { Logo } from "~/components/brand/logo";

export async function SiteFooter() {
  const t = await getTranslations("Landing.footer");
  return (
    <footer className="border-t">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-xs text-muted-foreground">
        <Logo className="text-foreground" />
        <p>{t("tagline")}</p>
        <p>© {new Date().getFullYear()} Tlachia · MIT</p>
      </div>
    </footer>
  );
}
