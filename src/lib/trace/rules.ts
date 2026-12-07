import { addDays } from "~/lib/date-key";
import type { TraceEventType } from "./forms";
import type { OrganizationKind } from "./flow";
import { stageIndex, type TraceStage } from "./stages";

/** Blocking violations. Mirrored in `Trace.rules.errors` (i18n). */
export const RULE_ERRORS = [
  "ALREADY_SLAUGHTERED",
  "NOT_SLAUGHTERED",
  "WITHDRAWAL_PERIOD_ACTIVE",
  "DEAD_ANIMAL_CANNOT_ENTER_FOOD_CHAIN",
  "CARCASS_EXCEEDS_LIVE_WEIGHT",
  "RECEIVER_KIND_NOT_ALLOWED",
  "RECEIVER_IS_CUSTODIAN",
] as const;
export type RuleError = (typeof RULE_ERRORS)[number];

/** Non-blocking compliance flags stored on the event. Mirrored in `Trace.rules.flags`. */
export const RULE_FLAGS = [
  "COLD_CHAIN_BREACH",
  "HEAT_STRESS",
  "ANIMAL_INJURED",
  "DEAD_ON_ARRIVAL",
  "LOW_YIELD",
  "LOW_DRESSING",
  "SEAL_BROKEN",
] as const;
export type RuleFlag = (typeof RULE_FLAGS)[number];

export type HistoryEvent = { type: string; occurredAt: Date; payload: Record<string, unknown> };

export type RuleInput = {
  type: TraceEventType;
  stage: TraceStage;
  occurredAt: Date;
  payload: Record<string, unknown>;
  history: readonly HistoryEvent[];
  receiverKind?: OrganizationKind;
  receiverIsCustodian?: boolean;
  acceptedReceiverKinds?: readonly OrganizationKind[];
};

export const COLD_CHAIN_MAX_C = 4;
export const LIVE_TRANSPORT_MAX_C = 35;
export const MIN_MEAT_YIELD = 0.55;
export const MIN_DRESSING = 0.5;

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);

/** Date at which the latest drug withdrawal period ends, or null if none applies. */
export function withdrawalEndsAt(history: readonly HistoryEvent[]): Date | null {
  let end: Date | null = null;
  for (const e of history) {
    if (e.type !== "TREATMENT") continue;
    const days = (num(e.payload.durationDays) ?? 0) + (num(e.payload.withdrawalDays) ?? 0);
    const candidate = addDays(e.occurredAt, days);
    if (!end || candidate > end) end = candidate;
  }
  return end;
}

export function meatYield(inputKg: number, outputKg: number): number {
  return inputKg > 0 ? outputKg / inputKg : 0;
}

export function evaluateRules(input: RuleInput): { errors: RuleError[]; flags: RuleFlag[] } {
  const { type, payload, history } = input;
  const errors: RuleError[] = [];
  const flags: RuleFlag[] = [];
  const slaughter = history.find((e) => e.type === "SLAUGHTER");

  if (input.receiverKind !== undefined) {
    if (input.receiverIsCustodian) errors.push("RECEIVER_IS_CUSTODIAN");
    if (input.acceptedReceiverKinds && !input.acceptedReceiverKinds.includes(input.receiverKind)) {
      errors.push("RECEIVER_KIND_NOT_ALLOWED");
    }
  }

  switch (type) {
    case "SLAUGHTER": {
      if (slaughter) errors.push("ALREADY_SLAUGHTERED");
      const end = withdrawalEndsAt(history);
      const at = typeof payload.slaughteredAt === "string" ? new Date(payload.slaughteredAt) : input.occurredAt;
      if (end && at < end) errors.push("WITHDRAWAL_PERIOD_ACTIVE");
      break;
    }
    case "CARCASS_GRADING": {
      if (!slaughter) {
        errors.push("NOT_SLAUGHTERED");
        break;
      }
      const live = num(slaughter.payload.liveWeightKg);
      const carcass = num(payload.carcassWeightKg);
      if (live && carcass) {
        if (carcass > live) errors.push("CARCASS_EXCEEDS_LIVE_WEIGHT");
        else if (carcass / live < MIN_DRESSING) flags.push("LOW_DRESSING");
      }
      break;
    }
    case "TRANSPORT_DELIVERY": {
      if (payload.arrivalCondition === "DEAD") {
        flags.push("DEAD_ON_ARRIVAL");
        if (input.receiverKind === "SLAUGHTERHOUSE") errors.push("DEAD_ANIMAL_CANNOT_ENTER_FOOD_CHAIN");
      }
      if (payload.arrivalCondition === "INJURED") flags.push("ANIMAL_INJURED");
      break;
    }
    case "MEAT_YIELD": {
      const y = meatYield(num(payload.inputKg) ?? 0, num(payload.outputKg) ?? 0);
      if (y < MIN_MEAT_YIELD) flags.push("LOW_YIELD");
      break;
    }
    case "RECEPTION":
      if (payload.sealIntact === false) flags.push("SEAL_BROKEN");
      break;
  }

  if ((type === "COLD_STORAGE" || type === "DISPATCH") && input.stage === "SLAUGHTER" && !slaughter) {
    errors.push("NOT_SLAUGHTERED");
  }

  const t = num(payload.temperatureC);
  if (t !== null) {
    const coldChain = stageIndex(input.stage) >= stageIndex("SLAUGHTER") && type !== "CARCASS_GRADING";
    if (coldChain && t > COLD_CHAIN_MAX_C) flags.push("COLD_CHAIN_BREACH");
    if (type.startsWith("TRANSPORT_") && t > LIVE_TRANSPORT_MAX_C) flags.push("HEAT_STRESS");
  }

  return { errors: [...new Set(errors)], flags: [...new Set(flags)] };
}
