"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { useRouter } from "~/i18n/navigation";
import { Reveal } from "./reveal";

export function VerifySection() {
  const t = useTranslations("Landing.verify");
  const router = useRouter();
  const [code, setCode] = useState("");
  return (
    <section id="verify" className="mx-auto grid max-w-3xl justify-items-center gap-6 px-6 py-28 text-center">
      <Reveal className="grid gap-3">
        <p className="font-mono text-xs text-primary">03 — {t("eyebrow")}</p>
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
        <p className="text-muted-foreground">{t("description")}</p>
      </Reveal>
      <form
        className="flex w-full max-w-md gap-2 rounded-xl bg-card p-1.5 hairline"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.trim()) router.push(`/trace/${encodeURIComponent(code.trim())}`);
        }}
      >
        <Input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("placeholder")} aria-label={t("placeholder")} className="h-9 font-mono shadow-none" />
        <Button type="submit" variant="primary" size="lg" className="h-9">{t("submit")} <ArrowRight /></Button>
      </form>
    </section>
  );
}
