import { useTranslations } from "next-intl";
import { LogoMark } from "~/components/brand/logo";
import { Button } from "~/components/ui/button";
import { Link } from "~/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <main className="grid min-h-svh place-items-center p-6">
      <div className="grid justify-items-center gap-4 text-center">
        <LogoMark className="size-10 text-muted-foreground" />
        <p className="font-mono text-xs text-muted-foreground">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">{t("title")}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">{t("description")}</p>
        <Button asChild variant="primary">
          <Link href="/">{t("cta")}</Link>
        </Button>
      </div>
    </main>
  );
}
