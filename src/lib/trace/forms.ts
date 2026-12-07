import { z } from "zod";
import { isDateKey } from "~/lib/date-key";
import type { TraceStage } from "./stages";

/**
 * Form registry — the single source of truth for every trace event.
 *
 * Each definition drives: the Zod schema (server + client), the dynamic form
 * UI, which stages accept it, and its i18n keys (`Trace.forms.<TYPE>`).
 */

export const TRACE_MODULES = [
  "registry",
  "breeding",
  "health",
  "transport",
  "slaughter",
  "processing",
  "logistics",
  "retail",
] as const;
export type TraceModule = (typeof TRACE_MODULES)[number];

export const OPTION_SETS = {
  feedType: ["PASTURE", "FORAGE", "SILAGE", "CONCENTRATE", "MIXED"],
  weighMethod: ["SCALE", "TAPE"],
  route: ["IM", "SC", "ID", "ORAL", "NASAL", "TOPICAL"],
  arrivalCondition: ["GOOD", "INJURED", "DEAD"],
  stunning: ["CAPTIVE_BOLT", "ELECTRICAL"],
  grade: ["SUPREMA", "SELECTA", "ESTANDAR", "COMERCIAL", "FUERA_DE_CLASIFICACION"],
  fatCover: ["NONE", "THIN", "MEDIUM", "THICK"],
  packageType: ["VACUUM", "TRAY", "MAP", "BULK"],
  cut: [
    "RIBEYE", "SIRLOIN", "T_BONE", "TENDERLOIN", "NEW_YORK", "PICANHA", "FLANK_INSIDE",
    "FLANK_OUTSIDE", "SKIRT", "BRISKET", "SHORT_RIB", "CHUCK", "SHOULDER_CLOD", "ROUND_TOP",
    "ROUND_BOTTOM", "EYE_OF_ROUND", "KNUCKLE", "SHANK", "NECK", "OXTAIL", "GROUND", "CARCASS_HALF",
  ],
} as const;
export type OptionSet = keyof typeof OPTION_SETS;

type Base = {
  name: string;
  required?: boolean;
  span?: 1 | 2;
  /** Personal/operational data hidden from the public trace page (still hashed). */
  private?: boolean;
};

export type FieldDef =
  | (Base & { kind: "text"; max?: number })
  | (Base & { kind: "textarea"; max?: number })
  | (Base & { kind: "number"; unit?: Unit; min: number; max: number; step?: number; integer?: boolean })
  | (Base & { kind: "date" })
  | (Base & { kind: "datetime" })
  | (Base & { kind: "boolean" })
  | (Base & { kind: "select"; options: OptionSet })
  | (Base & { kind: "organization" });

export type Unit = "kg" | "°C" | "ml" | "%" | "days" | "pH" | "units";

export type EventDefinition = {
  type: string;
  module: TraceModule;
  /** Stages of the animal in which the event may be recorded. */
  allowedStages: readonly TraceStage[];
  fields: readonly FieldDef[];
  /** Hidden from the picker: emitted by the system (e.g. animal creation). */
  system?: boolean;
  /** Event closes a stage (UI hint). */
  milestone?: boolean;
};

const PRE_SLAUGHTER = ["REGISTRATION", "BREEDING"] as const satisfies readonly TraceStage[];
const COLD_CHAIN = ["SLAUGHTER", "PROCESSING", "RETAIL"] as const satisfies readonly TraceStage[];
const temp = (name = "temperatureC", required = true): FieldDef =>
  ({ name, kind: "number", unit: "°C", min: -40, max: 50, step: 0.1, required });
const notes: FieldDef = { name: "notes", kind: "textarea", max: 1000, span: 2 };
const vet: FieldDef = { name: "vetLicense", kind: "text", max: 40, required: true, private: true };

export const EVENT_DEFINITIONS = [
  // ── Registro (antes "Sagarpa") ──
  {
    type: "ANIMAL_REGISTERED",
    module: "registry",
    allowedStages: [],
    system: true,
    milestone: true,
    fields: [],
  },
  {
    type: "FEATURES_RECORDED",
    module: "registry",
    allowedStages: PRE_SLAUGHTER,
    fields: [
      { name: "weightKg", kind: "number", unit: "kg", min: 15, max: 1500, step: 0.1, required: true },
      { name: "bodyCondition", kind: "number", min: 1, max: 9, step: 1, integer: true, required: true },
      { name: "coat", kind: "text", max: 60 },
      notes,
    ],
  },
  // ── Crianza ──
  {
    type: "FEEDING",
    module: "breeding",
    allowedStages: PRE_SLAUGHTER,
    fields: [
      { name: "feedType", kind: "select", options: "feedType", required: true },
      { name: "product", kind: "text", max: 120, required: true },
      { name: "quantityKg", kind: "number", unit: "kg", min: 0.1, max: 100_000, step: 0.1, required: true },
      { name: "periodStart", kind: "date", required: true },
      { name: "periodEnd", kind: "date", required: true },
      { name: "supplier", kind: "text", max: 120, private: true },
    ],
  },
  {
    type: "WEIGHING",
    module: "breeding",
    allowedStages: PRE_SLAUGHTER,
    fields: [
      { name: "weightKg", kind: "number", unit: "kg", min: 15, max: 1500, step: 0.1, required: true },
      { name: "method", kind: "select", options: "weighMethod", required: true },
    ],
  },
  // ── Sanidad (antes "Cuidados") ──
  {
    type: "VACCINATION",
    module: "health",
    allowedStages: PRE_SLAUGHTER,
    fields: [
      { name: "vaccine", kind: "text", max: 120, required: true },
      { name: "batch", kind: "text", max: 60, required: true },
      { name: "doseMl", kind: "number", unit: "ml", min: 0.1, max: 100, step: 0.1, required: true },
      { name: "route", kind: "select", options: "route", required: true },
      vet,
      { name: "nextDoseDate", kind: "date" },
    ],
  },
  {
    type: "TREATMENT",
    module: "health",
    allowedStages: PRE_SLAUGHTER,
    fields: [
      { name: "diagnosis", kind: "text", max: 160, required: true, span: 2 },
      { name: "drug", kind: "text", max: 120, required: true },
      { name: "doseMl", kind: "number", unit: "ml", min: 0.1, max: 500, step: 0.1, required: true },
      { name: "route", kind: "select", options: "route", required: true },
      { name: "durationDays", kind: "number", unit: "days", min: 1, max: 120, integer: true, required: true },
      { name: "withdrawalDays", kind: "number", unit: "days", min: 0, max: 365, integer: true, required: true },
      vet,
    ],
  },
  // ── Transporte ──
  {
    type: "TRANSPORT_PICKUP",
    module: "transport",
    allowedStages: PRE_SLAUGHTER,
    milestone: true,
    fields: [
      { name: "origin", kind: "text", max: 160, required: true },
      { name: "destination", kind: "text", max: 160, required: true },
      { name: "movementPermit", kind: "text", max: 40, required: true, private: true },
      { name: "plate", kind: "text", max: 15, required: true, private: true },
      { name: "driver", kind: "text", max: 120, required: true, private: true },
      temp("temperatureC", false),
    ],
  },
  {
    type: "TRANSPORT_DELIVERY",
    module: "transport",
    allowedStages: ["TRANSPORT"],
    milestone: true,
    fields: [
      { name: "receiverOrganizationId", kind: "organization", required: true, span: 2 },
      { name: "arrivalCondition", kind: "select", options: "arrivalCondition", required: true },
      temp("temperatureC", false),
      notes,
    ],
  },
  // ── Rastro ──
  {
    type: "SLAUGHTER",
    module: "slaughter",
    allowedStages: ["SLAUGHTER"],
    milestone: true,
    fields: [
      { name: "tifNumber", kind: "text", max: 20, required: true },
      { name: "inspector", kind: "text", max: 120, required: true, private: true },
      { name: "liveWeightKg", kind: "number", unit: "kg", min: 50, max: 1500, step: 0.1, required: true },
      { name: "stunning", kind: "select", options: "stunning", required: true },
      { name: "slaughteredAt", kind: "datetime", required: true },
    ],
  },
  {
    type: "CARCASS_GRADING",
    module: "slaughter",
    allowedStages: ["SLAUGHTER"],
    fields: [
      { name: "carcassWeightKg", kind: "number", unit: "kg", min: 20, max: 900, step: 0.1, required: true },
      { name: "grade", kind: "select", options: "grade", required: true },
      { name: "fatCover", kind: "select", options: "fatCover", required: true },
      { name: "ph", kind: "number", unit: "pH", min: 4.5, max: 7.5, step: 0.01, required: true },
      temp(),
    ],
  },
  // ── Empaquetado ──
  {
    type: "CUTTING",
    module: "processing",
    allowedStages: ["PROCESSING", "RETAIL"],
    fields: [
      { name: "cut", kind: "select", options: "cut", required: true },
      { name: "weightKg", kind: "number", unit: "kg", min: 0.05, max: 500, step: 0.001, required: true },
    ],
  },
  {
    type: "DEBONING",
    module: "processing",
    allowedStages: ["PROCESSING"],
    fields: [
      { name: "inputKg", kind: "number", unit: "kg", min: 1, max: 900, step: 0.01, required: true },
      { name: "boneKg", kind: "number", unit: "kg", min: 0, max: 400, step: 0.01, required: true },
    ],
  },
  {
    type: "MEAT_YIELD",
    module: "processing",
    allowedStages: ["PROCESSING"],
    fields: [
      { name: "inputKg", kind: "number", unit: "kg", min: 1, max: 900, step: 0.01, required: true },
      { name: "outputKg", kind: "number", unit: "kg", min: 0, max: 900, step: 0.01, required: true },
    ],
  },
  {
    type: "INJECTION",
    module: "processing",
    allowedStages: ["PROCESSING"],
    fields: [
      { name: "solution", kind: "text", max: 160, required: true },
      { name: "percent", kind: "number", unit: "%", min: 0, max: 30, step: 0.1, required: true },
    ],
  },
  {
    type: "PACKAGING",
    module: "processing",
    allowedStages: ["PROCESSING", "RETAIL"],
    fields: [
      { name: "cut", kind: "select", options: "cut", required: true },
      { name: "packageType", kind: "select", options: "packageType", required: true },
      { name: "units", kind: "number", unit: "units", min: 1, max: 10_000, integer: true, required: true },
      { name: "weightKg", kind: "number", unit: "kg", min: 0.05, max: 1000, step: 0.001, required: true },
      { name: "expiresAt", kind: "date", required: true },
    ],
  },
  // ── Logística en frío (almacenamiento, recepción y salidas de cualquier planta) ──
  {
    type: "RECEPTION",
    module: "logistics",
    allowedStages: ["PROCESSING", "RETAIL"],
    fields: [
      { name: "receivedWeightKg", kind: "number", unit: "kg", min: 0.05, max: 900, step: 0.01, required: true },
      temp(),
      { name: "sealIntact", kind: "boolean" },
    ],
  },
  {
    type: "COLD_STORAGE",
    module: "logistics",
    allowedStages: COLD_CHAIN,
    fields: [
      { name: "chamber", kind: "text", max: 40, required: true },
      temp(),
      { name: "enteredAt", kind: "datetime", required: true },
      { name: "exitedAt", kind: "datetime" },
    ],
  },
  {
    type: "DISPATCH",
    module: "logistics",
    allowedStages: ["SLAUGHTER", "PROCESSING"],
    milestone: true,
    fields: [
      { name: "receiverOrganizationId", kind: "organization", required: true, span: 2 },
      { name: "plate", kind: "text", max: 15, required: true, private: true },
      { name: "sealNumber", kind: "text", max: 40, private: true },
      temp(),
    ],
  },
  // ── Exhibición ──
  {
    type: "DISPLAY",
    module: "retail",
    allowedStages: ["RETAIL"],
    fields: [{ name: "displayCase", kind: "text", max: 60, required: true }, temp()],
  },
  {
    type: "SALE",
    module: "retail",
    allowedStages: ["RETAIL"],
    milestone: true,
    fields: [
      { name: "receipt", kind: "text", max: 40, required: true, private: true },
      { name: "units", kind: "number", unit: "units", min: 1, max: 10_000, integer: true, required: true },
      { name: "soldAt", kind: "datetime", required: true },
    ],
  },
] as const satisfies readonly EventDefinition[];

export type TraceEventType = (typeof EVENT_DEFINITIONS)[number]["type"];
export const TRACE_EVENT_TYPES = EVENT_DEFINITIONS.map((d) => d.type) as [TraceEventType, ...TraceEventType[]];

const BY_TYPE = new Map<string, EventDefinition>(EVENT_DEFINITIONS.map((d) => [d.type, d]));

export function getDefinition(type: string): EventDefinition | undefined {
  return BY_TYPE.get(type);
}

export function isTraceEventType(type: string): type is TraceEventType {
  return BY_TYPE.has(type);
}

/** Event types a user may record for an animal in `stage`, grouped by module. */
export function availableByModule(stage: TraceStage): { module: TraceModule; types: EventDefinition[] }[] {
  const all: readonly EventDefinition[] = EVENT_DEFINITIONS;
  return TRACE_MODULES.map((module) => ({
    module,
    types: all.filter((d) => d.module === module && !d.system && d.allowedStages.includes(stage)),
  })).filter((g) => g.types.length > 0);
}

// ───────────────────────────── Schema builder ─────────────────────────────

const isoDateTime = z.string().refine((v) => !Number.isNaN(Date.parse(v)), "INVALID_DATETIME");

function fieldSchema(field: FieldDef): z.ZodType {
  switch (field.kind) {
    case "text":
    case "textarea":
      return z.string().trim().min(field.required ? 1 : 0).max(field.max ?? 500);
    case "number": {
      let n = z.coerce.number().min(field.min).max(field.max);
      if (field.integer) n = n.int();
      return n;
    }
    case "date":
      return z.string().refine(isDateKey, "INVALID_DATE");
    case "datetime":
      return isoDateTime;
    case "boolean":
      return z.boolean();
    case "select":
      return z.enum(OPTION_SETS[field.options] as unknown as [string, ...string[]]);
    case "organization":
      return z.string().cuid();
  }
}

/** Cross-field invariants that a single field cannot express. Codes map to i18n. */
const CROSS_FIELD: Partial<Record<TraceEventType, (p: Record<string, unknown>) => string | null>> = {
  FEEDING: (p) => (String(p.periodEnd) < String(p.periodStart) ? "PERIOD_END_BEFORE_START" : null),
  DEBONING: (p) => (Number(p.boneKg) >= Number(p.inputKg) ? "BONE_EXCEEDS_INPUT" : null),
  MEAT_YIELD: (p) => (Number(p.outputKg) > Number(p.inputKg) ? "OUTPUT_EXCEEDS_INPUT" : null),
  COLD_STORAGE: (p) =>
    typeof p.exitedAt === "string" && Date.parse(p.exitedAt) < Date.parse(String(p.enteredAt))
      ? "EXIT_BEFORE_ENTRY"
      : null,
};

const schemaCache = new Map<string, z.ZodType<Record<string, unknown>>>();

export function payloadSchema(type: TraceEventType): z.ZodType<Record<string, unknown>> {
  const cached = schemaCache.get(type);
  if (cached) return cached;
  const def = getDefinition(type);
  if (!def) throw new Error(`Unknown trace event type ${type}`);

  const shape: Record<string, z.ZodType> = {};
  for (const field of def.fields) {
    const base = fieldSchema(field);
    shape[field.name] = field.required ? base : base.optional().or(z.literal("").transform(() => undefined));
  }
  const cross = CROSS_FIELD[type];
  const schema = z
    .object(shape)
    .strict()
    .superRefine((value, ctx) => {
      const code = cross?.(value);
      if (code) ctx.addIssue({ code: "custom", message: code, path: [] });
    }) as z.ZodType<Record<string, unknown>>;
  schemaCache.set(type, schema);
  return schema;
}

/** Strips private fields for the public trace page. */
export function publicPayload(type: string, payload: Record<string, unknown>): Record<string, unknown> {
  const def = getDefinition(type);
  if (!def) return {};
  const out: Record<string, unknown> = {};
  for (const field of def.fields) {
    if (field.private || field.kind === "organization") continue;
    if (payload[field.name] !== undefined) out[field.name] = payload[field.name];
  }
  return out;
}

/** i18n key for each unit (`Trace.units.<key>`). */
export const UNIT_KEY: Record<Unit, string> = {
  kg: "kg",
  "°C": "celsius",
  ml: "ml",
  "%": "percent",
  pH: "ph",
  days: "days",
  units: "units",
};
