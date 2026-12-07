import type { TraceStage } from "./stages";

/** Stage hues (CSS vars from globals.css). Plain module: usable by server and client components. */
export const STAGE_COLOR: Record<TraceStage, string> = {
  REGISTRATION: "var(--stage-registration)",
  BREEDING: "var(--stage-breeding)",
  TRANSPORT: "var(--stage-transport)",
  SLAUGHTER: "var(--stage-slaughter)",
  PROCESSING: "var(--stage-processing)",
  RETAIL: "var(--stage-retail)",
  SOLD: "var(--stage-sold)",
};
