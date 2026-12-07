"use client";

import { useTranslations } from "next-intl";
import type { UseFormRegister } from "react-hook-form";
import { Field, Input, NativeSelect, Textarea } from "~/components/ui/input";
import { cn } from "~/lib/cn";
import { OPTION_SETS, UNIT_KEY, type FieldDef } from "~/lib/trace/forms";

export type FormValues = Record<string, string | boolean>;

type Props = {
  type: string;
  field: FieldDef;
  register: UseFormRegister<FormValues>;
  error?: string;
  organizations?: { id: string; name: string; kind: string }[];
  autoFocus?: boolean;
};

/** Renders one input from the form registry definition. */
export function DynamicField({ type, field, register, error, organizations = [], autoFocus }: Props) {
  const t = useTranslations("Trace");
  const id = `f-${field.name}`;
  const label = `${t(`forms.${type}.fields.${field.name}`)}${field.required ? "" : ` · ${t("common.optional")}`}`;
  const common = { id, autoFocus, "aria-invalid": !!error, ...register(field.name) };
  const span = field.span === 2 || field.kind === "textarea" || field.kind === "organization" ? "col-span-2" : undefined;

  let control: React.ReactNode;
  switch (field.kind) {
    case "number":
      control = <Input type="number" inputMode="decimal" step={field.step ?? (field.integer ? 1 : "any")} min={field.min} max={field.max} className="tabular" {...common} />;
      break;
    case "date":
      control = <Input type="date" {...common} />;
      break;
    case "datetime":
      control = <Input type="datetime-local" {...common} />;
      break;
    case "textarea":
      control = <Textarea maxLength={field.max} {...common} />;
      break;
    case "boolean":
      control = (
        <label className="flex h-8 items-center gap-2 text-[13px]">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" {...register(field.name)} id={id} />
          {t("common.yes")}
        </label>
      );
      break;
    case "select":
      control = (
        <NativeSelect {...common}>
          <option value="">{t("common.choose")}</option>
          {OPTION_SETS[field.options].map((o) => (
            <option key={o} value={o}>{t(`options.${field.options}.${o}`)}</option>
          ))}
        </NativeSelect>
      );
      break;
    case "organization":
      control = (
        <NativeSelect {...common}>
          <option value="">{t("common.choosePartner")}</option>
          {organizations.map((o) => (
            <option key={o.id} value={o.id}>{o.name} · {t(`orgKinds.${o.kind}`)}</option>
          ))}
        </NativeSelect>
      );
      break;
    default:
      control = <Input maxLength={field.max} autoComplete="off" {...common} />;
  }

  return (
    <Field label={label} htmlFor={id} error={error} unit={field.kind === "number" && field.unit ? t(`units.${UNIT_KEY[field.unit]}`) : undefined} className={cn(span)}>
      {control}
    </Field>
  );
}
