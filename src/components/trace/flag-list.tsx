"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "../ui/badge";

export function FlagList({ flags }: { flags: readonly string[] }) {
  const t = useTranslations("Trace.rules.flags");
  if (flags.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {flags.map((f) => (
        <Badge key={f} tone="warning">
          <AlertTriangle />
          {t(f)}
        </Badge>
      ))}
    </div>
  );
}
