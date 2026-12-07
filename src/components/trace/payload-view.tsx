"use client";

import { useFormatter, useTranslations } from "next-intl";
import { getDefinition, UNIT_KEY, type FieldDef } from "~/lib/trace/forms";

/** Renders an event payload with translated labels, options and units. */
export function PayloadView({ type, payload, orgNames }: { type: string; payload: Record<string, unknown>; orgNames?: Record<string, string> }) {
  const t = useTranslations("Trace");
  const f = useFormatter();
  const def = getDefinition(type);
  const fields: readonly FieldDef[] = def?.fields.length
    ? def.fields
    : Object.keys(payload).map((name) => ({ name, kind: "text" }) as FieldDef);

  const render = (field: FieldDef, value: unknown): string => {
    if (value === undefined || value === null || value === "") return "—";
    switch (field.kind) {
      case "number":
        return `${f.number(Number(value), { maximumFractionDigits: 3 })}${field.unit ? ` ${t(`units.${UNIT_KEY[field.unit]}`)}` : ""}`;
      case "date":
        return f.dateTime(new Date(`${String(value)}T12:00:00Z`), { dateStyle: "medium" });
      case "datetime":
        return f.dateTime(new Date(String(value)), { dateStyle: "medium", timeStyle: "short" });
      case "boolean":
        return t(value ? "common.yes" : "common.no");
      case "select":
        return t(`options.${field.options}.${String(value)}`);
      case "organization":
        return orgNames?.[String(value)] ?? t("common.partner");
      default:
        return field.name === "sex" ? t(`sex.${String(value)}`) : String(value);
    }
  };

  const shown = fields.filter((fd) => payload[fd.name] !== undefined && payload[fd.name] !== "");
  if (shown.length === 0) return null;
  const label = (name: string) => (def?.fields.length ? t(`forms.${type}.fields.${name}`) : t(`common.payload.${name}`));

  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-3">
      {shown.map((fd) => (
        <div key={fd.name} className={fd.kind === "textarea" ? "col-span-full" : undefined}>
          <dt className="text-muted-foreground">{label(fd.name)}</dt>
          <dd className="tabular font-medium">{render(fd, payload[fd.name])}</dd>
        </div>
      ))}
    </dl>
  );
}
