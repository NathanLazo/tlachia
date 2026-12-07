"use client";

import { Languages, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "~/i18n/navigation";
import { useTheme } from "./theme";

export function ShellDock() {
  const t = useTranslations("Shell");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const { theme, toggle } = useTheme();
  return (
    <footer className="hidden h-9 shrink-0 items-center justify-between border-t px-3 text-[11px] text-muted-foreground md:flex">
      <span className="flex items-center gap-1.5">
        <span className="size-1.5 rounded-full bg-success" aria-hidden />
        {t("ledgerOnline")}
      </span>
      <div className="flex items-center gap-1">
        <button type="button" onClick={toggle} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:bg-accent hover:text-foreground" aria-label={t("theme")}>
          {theme === "dark" ? <Moon className="size-3.5" /> : <Sun className="size-3.5" />}
        </button>
        <button
          type="button"
          onClick={() => router.replace(pathname, { locale: locale === "es" ? "en" : "es" })}
          className="inline-flex items-center gap-1 rounded px-1.5 py-1 uppercase hover:bg-accent hover:text-foreground"
          aria-label={t("language")}
        >
          <Languages className="size-3.5" />
          {locale}
        </button>
      </div>
    </footer>
  );
}
