"use client";

import { ArrowRight, ChevronLeft } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { FlagList } from "~/components/trace/flag-list";
import { StageBadge } from "~/components/trace/stage-badge";
import { Alert } from "~/components/ui/alert";
import { Button } from "~/components/ui/button";
import { Dialog, DialogBody, DialogChrome, DialogContent, DialogFooterBar } from "~/components/ui/dialog";
import { Field, Input } from "~/components/ui/input";
import { cn } from "~/lib/cn";
import { mutationCode } from "~/lib/envelope";
import { acceptedReceiverKinds, nextStage, transfersCustody, type OrganizationKind } from "~/lib/trace/flow";
import { availableByModule, payloadSchema, type EventDefinition, type TraceEventType } from "~/lib/trace/forms";
import { evaluateRules } from "~/lib/trace/rules";
import type { TraceStage } from "~/lib/trace/stages";
import { api, type RouterOutputs } from "~/trpc/react";
import { DynamicField, type FormValues } from "./dynamic-field";

type Animal = NonNullable<RouterOutputs["animals"]["byId"]["result"]>;
type HistoryEvent = NonNullable<RouterOutputs["animals"]["events"]["result"]>[number];

const localNow = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

/** Converts raw form strings into the typed payload the registry schema expects. */
function toPayload(def: EventDefinition, values: FormValues): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of def.fields) {
    const v = values[f.name];
    if (f.kind === "boolean") {
      out[f.name] = Boolean(v);
      continue;
    }
    if (v === undefined || v === "" || typeof v === "boolean") continue;
    if (f.kind === "number") out[f.name] = Number(v);
    else if (f.kind === "datetime") out[f.name] = new Date(v).toISOString();
    else out[f.name] = v.trim();
  }
  return out;
}

export function RecordEventDialog({ open, onOpenChange, animal, history }: { open: boolean; onOpenChange: (o: boolean) => void; animal: Animal; history: HistoryEvent[] }) {
  const t = useTranslations("Composer");
  const tt = useTranslations("Trace");
  const tc = useTranslations("Common");
  const reduce = useReducedMotion();
  const utils = api.useUtils();
  const groups = useMemo(() => availableByModule(animal.stage), [animal.stage]);
  const [def, setDef] = useState<EventDefinition | null>(null);
  const [occurredAt, setOccurredAt] = useState(localNow);
  const idempotencyKey = useMemo(() => (def ? crypto.randomUUID() : ""), [def]);
  const form = useForm<FormValues>({ defaultValues: {} });
  const values = useWatch({ control: form.control });

  // Every close path goes through here, so state resets without an effect.
  const setOpen = (o: boolean) => {
    if (!o) {
      setDef(null);
      form.reset({});
    }
    onOpenChange(o);
  };

  const handoff = def ? transfersCustody(def.type as TraceEventType) : false;
  const kinds = useMemo(() => (def ? acceptedReceiverKinds(def.type as TraceEventType, animal.stage) : []), [def, animal.stage]);
  const directory = api.organization.directory.useQuery({ kinds: [...kinds] }, { enabled: open && handoff });
  const organizations = useMemo(() => directory.data?.result ?? [], [directory.data?.result]);

  // Live preview: the same pure rules the server runs.
  const preview = useMemo(() => {
    if (!def) return null;
    const type = def.type as TraceEventType;
    const payload = toPayload(def, values as FormValues);
    const receiver = organizations.find((o) => o.id === payload.receiverOrganizationId);
    const receiverKind = receiver?.kind as OrganizationKind | undefined;
    const rules = evaluateRules({
      type,
      stage: animal.stage,
      occurredAt: new Date(occurredAt),
      payload,
      history: history.map((h) => ({ type: h.type, occurredAt: new Date(h.occurredAt), payload: h.payload })),
      ...(receiver ? { receiverKind, receiverIsCustodian: receiver.id === animal.custodian.id, acceptedReceiverKinds: kinds } : {}),
    });
    return { next: nextStage(type, animal.stage, { receiverKind }) as TraceStage, ...rules };
  }, [def, values, organizations, animal, history, occurredAt, kinds]);

  const record = api.events.create.useMutation({
    onSuccess: async (res) => {
      if (!res.result) {
        const details = res.details?.length ? `: ${res.details.map((d) => tt(`rules.errors.${d}`)).join(", ")}` : "";
        toast.error(`${tc(`errors.codes.${mutationCode(res)}`)}${details}`);
        return;
      }
      toast.success(t("success", { title: tt(`forms.${res.result.type}.title`) }));
      await Promise.all([utils.animals.byId.invalidate({ id: animal.id }), utils.animals.events.invalidate({ id: animal.id }), utils.overview.invalidate()]);
      setOpen(false);
    },
    onError: (e) => toast.error(tc(`errors.codes.${mutationCode(e)}`)),
  });

  const submit = form.handleSubmit((raw) => {
    if (!def) return;
    const payload = toPayload(def, raw);
    const parsed = payloadSchema(def.type as TraceEventType).safeParse(payload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const name = String(issue.path[0] ?? def.fields[0]?.name ?? "");
        const code = /^[A-Z_]+$/.test(issue.message) ? issue.message : "INVALID";
        form.setError(name, { message: tt(`validation.${code}`) });
      }
      return;
    }
    if (preview && preview.errors.length > 0) return;
    record.mutate({
      animalId: animal.id,
      type: def.type as TraceEventType,
      occurredAt: new Date(occurredAt).toISOString(),
      payload: parsed.data,
      idempotencyKey,
    });
  });

  const slide = reduce ? {} : { initial: { opacity: 0, x: 12 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -12 }, transition: { duration: 0.18 } };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent size="xl">
        <form onSubmit={submit} className="flex min-h-0 flex-col" noValidate>
          <DialogChrome
            context={animal.earTag}
            title={def ? tt(`forms.${def.type}.title`) : t("title")}
            description={def ? tt(`forms.${def.type}.description`) : t("description")}
          />
          <DialogBody className="min-h-72">
            <AnimatePresence mode="wait" initial={false}>
              {!def ? (
                <motion.div key="pick" {...slide} className="grid gap-5">
                  {groups.length === 0 && <p className="text-sm text-muted-foreground">{t("none")}</p>}
                  {groups.map((g) => (
                    <section key={g.module} className="grid gap-2">
                      <h3 className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">{tt(`modules.${g.module}`)}</h3>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {g.types.map((d, i) => (
                          <button
                            key={d.type}
                            type="button"
                            autoFocus={i === 0 && g === groups[0]}
                            onClick={() => {
                              form.reset({});
                              setOccurredAt(localNow());
                              setDef(d);
                            }}
                            className="group grid gap-0.5 rounded-lg p-3 text-left hairline transition-[background-color,box-shadow] hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:outline-none"
                          >
                            <span className="flex items-center justify-between text-[13px] font-medium">
                              {tt(`forms.${d.type}.title`)}
                              <ArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-[opacity,transform] group-hover:translate-x-0.5 group-hover:opacity-100" />
                            </span>
                            <span className="text-xs text-muted-foreground">{tt(`forms.${d.type}.description`)}</span>
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
                </motion.div>
              ) : (
                <motion.div key={def.type} {...slide} className="grid gap-5">
                  <div className="grid grid-cols-2 gap-4">
                    <Field label={t("occurredAt")} htmlFor="occurredAt" className="col-span-2 sm:col-span-1">
                      <Input id="occurredAt" type="datetime-local" value={occurredAt} max={localNow()} onChange={(e) => setOccurredAt(e.target.value)} required />
                    </Field>
                    <div className="hidden sm:block" />
                    {def.fields.map((field, i) => (
                      <DynamicField
                        key={field.name}
                        type={def.type}
                        field={field}
                        register={form.register}
                        error={form.formState.errors[field.name]?.message}
                        organizations={organizations}
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>

                  {preview && (
                    <div className="grid gap-2 rounded-lg bg-muted/50 p-3 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-muted-foreground">{t("preview")}</span>
                        <StageBadge stage={animal.stage} />
                        <ArrowRight className="size-3 text-muted-foreground" />
                        <StageBadge stage={preview.next} />
                        {handoff && <span className="text-muted-foreground">· {t("handoff")}</span>}
                      </div>
                      <FlagList flags={preview.flags} />
                      {preview.errors.length > 0 && (
                        <Alert title={t("blocked")} description={preview.errors.map((e) => tt(`rules.errors.${e}`)).join(" · ")} />
                      )}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </DialogBody>
          <DialogFooterBar className={cn(def ? "justify-between" : "justify-end")}>
            {def && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setDef(null)}>
                <ChevronLeft /> {t("change")}
              </Button>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>{tc("actions.cancel")}</Button>
              {def && (
                <Button type="submit" variant="primary" size="sm" pending={record.isPending} disabled={!!preview?.errors.length}>
                  {t("submit")}
                </Button>
              )}
            </div>
          </DialogFooterBar>
        </form>
      </DialogContent>
    </Dialog>
  );
}
