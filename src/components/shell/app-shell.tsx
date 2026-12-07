"use client";

import { PanelLeft } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { Link, usePathname } from "~/i18n/navigation";
import { cn } from "~/lib/cn";
import { LogoMark } from "../brand/logo";
import { APP_NAV } from "./nav";
import { ShellDock } from "./shell-dock";
import { UserMenu, type ShellViewer } from "./user-menu";

const COOKIE = "sidebar_state";

export function AppShell({ viewer, defaultOpen, children }: { viewer: ShellViewer; defaultOpen: boolean; children: React.ReactNode }) {
  const t = useTranslations("Shell");
  const pathname = usePathname();
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    document.cookie = `${COOKIE}=${open}; path=/; max-age=31536000; samesite=lax`;
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const current = APP_NAV.find((n) => pathname.startsWith(n.href));

  return (
    <div className="flex h-svh bg-sidebar p-2 pl-0 max-md:pl-2">
      <aside
        data-state={open ? "expanded" : "collapsed"}
        className={cn(
          "hidden shrink-0 flex-col gap-1 px-2 transition-[width] duration-200 ease-out md:flex",
          open ? "w-56" : "w-14",
        )}
      >
        <Link href="/dashboard" className="flex h-10 items-center gap-2 px-2 font-semibold tracking-tight">
          <LogoMark className="size-5 shrink-0" />
          {open && <span>tlachia</span>}
        </Link>
        <nav aria-label={t("navLabel")} className="mt-2 grid gap-0.5">
          {APP_NAV.map((item) => {
            const active = item.key === current?.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? "page" : undefined}
                title={open ? undefined : t(`nav.${item.key}`)}
                className={cn(
                  "relative flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground",
                  active && "text-foreground",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="nav-active"
                    transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    className="absolute inset-0 rounded-md bg-canvas hairline"
                  />
                )}
                <item.icon className="relative size-4 shrink-0" />
                {open && <span className="relative truncate">{t(`nav.${item.key}`)}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto">
          <UserMenu viewer={viewer} compact={!open} />
        </div>
      </aside>

      <div className="flex h-[calc(100svh-1rem)] min-w-0 flex-1 flex-col overflow-hidden rounded-xl bg-canvas hairline shadow-sm">
        <header className="flex h-10 shrink-0 items-center gap-2 border-b px-2 backdrop-blur">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="hidden rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground md:inline-flex"
            aria-label={t("toggleSidebar")}
          >
            <PanelLeft className="size-4" />
          </button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="truncate text-muted-foreground">{viewer.organizationName}</span>
            {current && (
              <>
                <span className="text-muted-foreground/40">/</span>
                <span className="truncate font-medium">{t(`nav.${current.key}`)}</span>
              </>
            )}
          </nav>
        </header>
        <main data-slot="shell-content" key={pathname} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
          {children}
        </main>
        <ShellDock />
      </div>

      {/* Mobile tab bar */}
      <nav aria-label={t("navLabel")} className="fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-2xl bg-popover/90 p-1.5 shadow-xl backdrop-blur-xl hairline md:hidden">
        {APP_NAV.map((item) => {
          const active = item.key === current?.key;
          return (
            <Link key={item.key} href={item.href} aria-current={active ? "page" : undefined} className={cn("flex flex-col items-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] text-muted-foreground", active && "bg-accent text-foreground")}>
              <item.icon className="size-4" />
              {t(`nav.${item.key}`)}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
