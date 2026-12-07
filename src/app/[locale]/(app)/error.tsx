"use client";

import { useTranslations } from "next-intl";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";

export default function AppError({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations("Common");
  return (
    <div className="p-6">
      <Alert title={t("errors.generic")} action={<Button size="sm" onClick={reset}>{t("actions.retry")}</Button>} />
    </div>
  );
}
