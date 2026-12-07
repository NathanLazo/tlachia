"use client";

import { Check, Copy } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { cn } from "~/lib/cn";

export const shortHash = (h: string, n = 6) => (h.length > n * 2 ? `${h.slice(0, n)}…${h.slice(-4)}` : h);

export function HashChip({ value, label, className }: { value: string; label?: string; className?: string }) {
  const t = useTranslations("Common.actions");
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(value).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1200);
        });
      }}
      title={value}
      aria-label={`${label ?? t("copy")}: ${value}`}
      className={cn("group inline-flex h-5 items-center gap-1 rounded-md bg-muted px-1.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground", className)}
    >
      {label && <span className="text-muted-foreground/60">{label}</span>}
      {shortHash(value)}
      {copied ? <Check className="size-3 text-success" /> : <Copy className="size-3 opacity-0 transition-opacity group-hover:opacity-60" />}
    </button>
  );
}
