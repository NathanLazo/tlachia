"use client";

import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Field, Input, NativeSelect } from "~/components/ui/input";
import { Link, useRouter } from "~/i18n/navigation";
import { mutationCode } from "~/lib/envelope";
import { api } from "~/trpc/react";

const KINDS = ["RANCH", "TRANSPORT", "SLAUGHTERHOUSE", "PACKER", "RETAIL", "REGULATOR"] as const;
type Kind = (typeof KINDS)[number];

export function SignUpForm() {
  const t = useTranslations("Auth");
  const tt = useTranslations("Trace");
  const tc = useTranslations("Common");
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const signUp = api.organization.signUp.useMutation();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const input = {
      name: String(d.get("name") ?? ""),
      email: String(d.get("email") ?? ""),
      password: String(d.get("password") ?? ""),
      organizationName: String(d.get("organizationName") ?? ""),
      organizationKind: String(d.get("organizationKind")) as Kind,
      registryKey: String(d.get("registryKey") ?? "") || undefined,
    };
    setPending(true);
    try {
      const res = await signUp.mutateAsync(input);
      if (!res.result) return void toast.error(tc(`errors.codes.${mutationCode(res)}`));
      await signIn("credentials", { email: input.email, password: input.password, redirect: false });
      router.replace("/dashboard");
      router.refresh();
    } catch (error: unknown) {
      toast.error(tc(`errors.codes.${mutationCode(error)}`));
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-5">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{t("signup.title")}</h1>
        <p className="text-[13px] text-muted-foreground">{t("signup.description")}</p>
      </div>
      <fieldset className="grid gap-4">
        <legend className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{t("signup.you")}</legend>
        <Field label={t("fields.name")} htmlFor="name"><Input id="name" name="name" autoComplete="name" autoFocus required minLength={2} className="h-9" /></Field>
        <Field label={t("fields.email")} htmlFor="email"><Input id="email" name="email" type="email" autoComplete="email" required className="h-9" /></Field>
        <Field label={t("fields.password")} htmlFor="password" hint={t("hints.password")}><Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required className="h-9" /></Field>
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-4">
        <legend className="mb-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{t("signup.organization")}</legend>
        <Field label={t("fields.organizationName")} htmlFor="organizationName" className="col-span-2"><Input id="organizationName" name="organizationName" required minLength={2} className="h-9" /></Field>
        <Field label={t("fields.organizationKind")} htmlFor="organizationKind">
          <NativeSelect id="organizationKind" name="organizationKind" defaultValue="RANCH" className="h-9">
            {KINDS.map((k) => <option key={k} value={k}>{tt(`orgKinds.${k}`)}</option>)}
          </NativeSelect>
        </Field>
        <Field label={t("fields.registryKey")} htmlFor="registryKey"><Input id="registryKey" name="registryKey" placeholder="UPP / TIF" className="h-9 font-mono" /></Field>
      </fieldset>
      <Button type="submit" variant="primary" size="lg" pending={pending}>{t("signup.submit")}</Button>
      <p className="text-center text-xs text-muted-foreground">
        {t("signup.haveAccount")} <Link href="/login" className="text-foreground underline-offset-4 hover:underline">{t("signup.login")}</Link>
      </p>
    </form>
  );
}
