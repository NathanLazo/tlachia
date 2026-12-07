"use client";

import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Field, Input } from "~/components/ui/input";
import { Link, useRouter } from "~/i18n/navigation";

export function LoginForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setPending(true);
    setFailed(false);
    const res = await signIn("credentials", { email: data.get("email"), password: data.get("password"), redirect: false });
    setPending(false);
    if (!res || res.error) return setFailed(true);
    router.replace("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("login.title")}</h1>
        <p className="text-[13px] text-muted-foreground">{t("login.description")}</p>
      </div>
      {failed && <Alert title={t("login.failed")} />}
      <Field label={t("fields.email")} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" autoFocus required className="h-9" />
      </Field>
      <Field label={t("fields.password")} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" minLength={8} required className="h-9" />
      </Field>
      <Button type="submit" variant="primary" size="lg" pending={pending}>{t("login.submit")}</Button>
      <p className="text-center text-xs text-muted-foreground">
        {t("login.noAccount")} <Link href="/signup" className="text-foreground underline-offset-4 hover:underline">{t("login.signup")}</Link>
      </p>
    </form>
  );
}
