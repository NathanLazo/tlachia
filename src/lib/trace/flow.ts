import type { TraceEventType } from "./forms";
import type { TraceStage } from "./stages";

export type OrganizationKind = "RANCH" | "TRANSPORT" | "SLAUGHTERHOUSE" | "PACKER" | "RETAIL" | "REGULATOR";

export type TransitionContext = { receiverKind?: OrganizationKind };

/** Stage of the animal after recording `type` while in `current`. Pure; shared by UI preview and server. */
export function nextStage(type: TraceEventType, current: TraceStage, ctx: TransitionContext = {}): TraceStage {
  switch (type) {
    case "ANIMAL_REGISTERED":
      return "REGISTRATION";
    case "FEEDING":
    case "WEIGHING":
    case "VACCINATION":
    case "TREATMENT":
      return current === "REGISTRATION" ? "BREEDING" : current;
    case "TRANSPORT_PICKUP":
      return "TRANSPORT";
    case "TRANSPORT_DELIVERY":
      return ctx.receiverKind === "SLAUGHTERHOUSE" ? "SLAUGHTER" : "BREEDING";
    case "DISPATCH":
      return current === "SLAUGHTER" ? "PROCESSING" : current === "PROCESSING" ? "RETAIL" : current;
    case "SALE":
      return "SOLD";
    default:
      return current;
  }
}

/** Events that hand custody to another organization (payload.receiverOrganizationId). */
export function transfersCustody(type: TraceEventType): boolean {
  return type === "TRANSPORT_DELIVERY" || type === "DISPATCH";
}

/** Organization kinds that may receive custody at each hand-off. */
export function acceptedReceiverKinds(type: TraceEventType, current: TraceStage): readonly OrganizationKind[] {
  if (type === "TRANSPORT_DELIVERY") return ["RANCH", "SLAUGHTERHOUSE"];
  if (type === "DISPATCH") return current === "SLAUGHTER" ? ["PACKER", "RETAIL"] : ["RETAIL"];
  return [];
}
