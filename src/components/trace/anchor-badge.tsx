"use client";

import { Check, CircleDashed, ExternalLink, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "../ui/badge";

export type AnchorStatus = "PENDING" | "ANCHORED" | "FAILED" | "SKIPPED";

export function AnchorBadge({ status, href }: { status: AnchorStatus; href?: string | null }) {
  const t = useTranslations("Trace.anchor");
  const tone = status === "ANCHORED" ? "success" : status === "FAILED" ? "danger" : status === "PENDING" ? "warning" : "neutral";
  const Icon = status === "ANCHORED" ? Check : status === "FAILED" ? X : CircleDashed;
  const badge = (
    <Badge tone={tone}>
      <Icon className={status === "PENDING" ? "animate-spin [animation-duration:3s]" : undefined} />
      {t(status)}
      {href && <ExternalLink className="opacity-60" />}
    </Badge>
  );
  return href ? (
    <a href={href} target="_blank" rel="noreferrer" className="rounded-full focus-visible:ring-2 focus-visible:ring-ring">
      {badge}
    </a>
  ) : (
    badge
  );
}
