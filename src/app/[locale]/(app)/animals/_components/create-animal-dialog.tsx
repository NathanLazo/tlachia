"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Dialog, DialogBody, DialogChrome, DialogContent, DialogFooterBar } from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Field, Input, NativeSelect } from "~/components/ui/input";
import { mutationCode } from "~/lib/envelope";
import { toDateKey } from "~/lib/date-key";
import { EAR_TAG_PATTERN, normalizeEarTag } from "~/lib/trace/normalize";
import { api } from "~/trpc/react";

const BREEDS = ["Angus", "Brahman", "Charolais", "Simmental", "Hereford", "Beefmaster", "Brangus", "Suizo", "Cebú", "Cruza"];

const formSchema = z.object({
  earTag: z.string().transform(normalizeEarTag).refine((v) => EAR_TAG_PATTERN.test(v), "INVALID_EAR_TAG"),
  breed: z.string().trim().min(2, "REQUIRED"),
  sex: z.enum(["MALE", "FEMALE"]),
  birthDate: z.string().min(10, "REQUIRED").refine((v) => v <= toDateKey(new Date()), "FUTURE_DATE"),
});
type FormIn = z.input<typeof formSchema>;
type FormOut = z.output<typeof formSchema>;

export function CreateAnimalDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (o: boolean) => void; onCreated: (id: string) => void }) {
  const t = useTranslations("Animals.create");
  const tc = useTranslations("Common");
  const tv = useTranslations("Trace.validation");
  const tt = useTranslations("Trace");
  const utils = api.useUtils();
  // One idempotency key per open attempt.
  const idempotencyKey = useMemo(() => (open ? crypto.randomUUID() : ""), [open]);
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(formSchema),
    defaultValues: { earTag: "", breed: "", sex: "FEMALE", birthDate: "" },
  });
  useEffect(() => {
    if (open) form.reset();
  }, [open, form]);

  const create = api.animals.create.useMutation({
    onSuccess: async (res) => {
      if (!res.result) {
        toast.error(tc(`errors.codes.${mutationCode(res)}`));
        return;
      }
      toast.success(t("success"));
      await utils.animals.list.invalidate();
      onOpenChange(false);
      onCreated(res.result.id);
    },
    onError: (e) => toast.error(tc(`errors.codes.${mutationCode(e)}`)),
  });

  const err = (name: keyof FormIn) => {
    const m = form.formState.errors[name]?.message;
    return m ? tv(m.startsWith("INVALID") || m === "REQUIRED" || m === "FUTURE_DATE" ? m : "INVALID") : undefined;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="md">
        <form onSubmit={form.handleSubmit((v) => create.mutate({ ...v, idempotencyKey }))} className="flex min-h-0 flex-col" noValidate>
          <DialogChrome context={tt("modules.registry")} title={t("title")} description={t("description")} />
          <DialogBody className="grid grid-cols-2 gap-4">
            <Field label={t("fields.earTag")} htmlFor="earTag" hint={t("hints.earTag")} error={err("earTag")} className="col-span-2">
              <Input id="earTag" autoFocus autoComplete="off" placeholder="0001234567" className="font-mono uppercase" aria-invalid={!!err("earTag")} {...form.register("earTag")} />
            </Field>
            <Field label={t("fields.breed")} htmlFor="breed" error={err("breed")}>
              <Input id="breed" list="breeds" aria-invalid={!!err("breed")} {...form.register("breed")} />
              <datalist id="breeds">{BREEDS.map((b) => <option key={b} value={b} />)}</datalist>
            </Field>
            <Field label={t("fields.sex")} htmlFor="sex">
              <NativeSelect id="sex" {...form.register("sex")}>
                <option value="FEMALE">{tt("sex.FEMALE")}</option>
                <option value="MALE">{tt("sex.MALE")}</option>
              </NativeSelect>
            </Field>
            <Field label={t("fields.birthDate")} htmlFor="birthDate" error={err("birthDate")} className="col-span-2">
              <Input id="birthDate" type="date" max={toDateKey(new Date())} aria-invalid={!!err("birthDate")} {...form.register("birthDate")} />
            </Field>
          </DialogBody>
          <DialogFooterBar>
            <Button type="button" variant="ghost" size="sm" onClick={() => onOpenChange(false)}>{tc("actions.cancel")}</Button>
            <Button type="submit" variant="primary" size="sm" pending={create.isPending}>{t("submit")}</Button>
          </DialogFooterBar>
        </form>
      </DialogContent>
    </Dialog>
  );
}
