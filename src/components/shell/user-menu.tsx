"use client";

import { LogOut } from "lucide-react";
import { signOut } from "next-auth/react";
import { useTranslations } from "next-intl";
import { cn } from "~/lib/cn";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";

export type ShellViewer = { name: string; email: string; organizationName: string; role: string };

export function UserMenu({ viewer, compact }: { viewer: ShellViewer; compact: boolean }) {
  const t = useTranslations("Shell");
  const tr = useTranslations("Trace.roles");
  const initials = viewer.name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn("flex w-full items-center gap-2 rounded-md p-1.5 text-left hover:bg-accent", compact && "justify-center")}>
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">{initials}</span>
        {!compact && (
          <span className="grid min-w-0 leading-tight">
            <span className="truncate text-[13px] font-medium">{viewer.name}</span>
            <span className="truncate text-[11px] text-muted-foreground">{tr(viewer.role)}</span>
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel>
          <span className="block truncate text-foreground">{viewer.name}</span>
          <span className="block truncate">{viewer.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut({ callbackUrl: "/" })}>
          <LogOut />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
