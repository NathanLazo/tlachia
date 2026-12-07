/** Supply-chain stages. Order and numeric codes mirror `stage` in the Solana program. */
export const TRACE_STAGES = [
  "REGISTRATION",
  "BREEDING",
  "TRANSPORT",
  "SLAUGHTER",
  "PROCESSING",
  "RETAIL",
  "SOLD",
] as const;

export type TraceStage = (typeof TRACE_STAGES)[number];

export const STAGE_CODE: Record<TraceStage, number> = {
  REGISTRATION: 0,
  BREEDING: 1,
  TRANSPORT: 2,
  SLAUGHTER: 3,
  PROCESSING: 4,
  RETAIL: 5,
  SOLD: 6,
};

/** Stages shown as the journey rail (SOLD is the terminal state of RETAIL). */
export const JOURNEY_STAGES = TRACE_STAGES.filter((s) => s !== "SOLD");

export function stageIndex(stage: TraceStage): number {
  return STAGE_CODE[stage];
}

export function isTerminal(stage: TraceStage): boolean {
  return stage === "SOLD";
}
