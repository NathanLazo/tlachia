"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "~/components/ui/button";
import { Field, Input, Textarea } from "~/components/ui/input";
import { mutationCode } from "~/lib/envelope";
import { api } from "~/trpc/react";
import { Reveal } from "./reveal";

export function ContactSection() {
  const t = useTranslations("Landing.contact");
  const tc = useTranslations("Common");
  const [sent, setSent] = useState(false);
  const contact = api.public.contact.useMutation({
    onSuccess: (r) => (r.result ? setSent(true) : toast.error(tc(`errors.codes.${mutationCode(r)}`))),
    onError: (e) => toast.error(tc(`errors.codes.${mutationCode(e)}`)),
  });
  const newsletter = api.public.newsletter.useMutation({
    onSuccess: (r) => (r.result ? toast.success(t("newsletter.done")) : toast.error(tc(`errors.codes.${mutationCode(r)}`))),
    onError: (e) => toast.error(tc(`errors.codes.${mutationCode(e)}`)),
  });

  return (
    <section id="contact" className="border-t bg-card/40">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-28 lg:grid-cols-2">
        <Reveal className="grid content-start gap-3">
          <p className="font-mono text-xs text-primary">04 — {t("eyebrow")}</p>
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
          <p className="text-muted-foreground">{t("description")}</p>
          <form
            className="mt-6 flex max-w-sm gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const email = String(new FormData(e.currentTarget).get("email") ?? "");
              newsletter.mutate({ email });
            }}
          >
            <Input name="email" type="email" required placeholder={t("newsletter.placeholder")} aria-label={t("newsletter.placeholder")} className="h-9" />
            <Button type="submit" size="lg" className="h-9" pending={newsletter.isPending}>{t("newsletter.submit")}</Button>
          </form>
        </Reveal>
        <Reveal delay={0.1}>
          {sent ? (
            <div className="grid h-full place-items-center rounded-2xl bg-background p-10 text-center hairline">
              <p className="text-lg font-medium">{t("sent")}</p>
            </div>
          ) : (
            <form
              className="grid grid-cols-2 gap-4 rounded-2xl bg-background p-6 hairline"
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                contact.mutate({
                  name: String(d.get("name") ?? ""),
                  email: String(d.get("email") ?? ""),
                  phone: String(d.get("phone") ?? "") || undefined,
                  country: String(d.get("country") ?? "") || undefined,
                  message: String(d.get("message") ?? ""),
                  acceptedTerms: true, // checkbox is `required`; the server validates z.literal(true)
                });
              }}
            >
              <Field label={t("fields.name")} htmlFor="c-name" className="col-span-2 sm:col-span-1"><Input id="c-name" name="name" required minLength={2} autoComplete="name" /></Field>
              <Field label={t("fields.email")} htmlFor="c-email" className="col-span-2 sm:col-span-1"><Input id="c-email" name="email" type="email" required autoComplete="email" /></Field>
              <Field label={t("fields.phone")} htmlFor="c-phone" className="col-span-2 sm:col-span-1"><Input id="c-phone" name="phone" type="tel" autoComplete="tel" /></Field>
              <Field label={t("fields.country")} htmlFor="c-country" className="col-span-2 sm:col-span-1"><Input id="c-country" name="country" autoComplete="country-name" /></Field>
              <Field label={t("fields.message")} htmlFor="c-message" className="col-span-2"><Textarea id="c-message" name="message" required minLength={10} rows={4} /></Field>
              <label className="col-span-2 flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" name="terms" required className="size-4 accent-[var(--primary)]" />
                {t("fields.terms")}
              </label>
              <Button type="submit" variant="primary" className="col-span-2" size="lg" pending={contact.isPending}>{t("submit")}</Button>
            </form>
          )}
        </Reveal>
      </div>
    </section>
  );
}
