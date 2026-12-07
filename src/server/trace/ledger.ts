import "server-only";
import type { Prisma } from "@prisma/client";
import { getDefinition, payloadSchema, type TraceEventType } from "~/lib/trace/forms";
import { acceptedReceiverKinds, nextStage, transfersCustody, type OrganizationKind } from "~/lib/trace/flow";
import { chainHead, eventHashOf } from "~/lib/trace/hash";
import { evaluateRules } from "~/lib/trace/rules";
import { isTerminal, type TraceStage } from "~/lib/trace/stages";
import { DomainError } from "~/server/api/contract";
import type { Viewer } from "~/server/auth/viewer";
import type { Tx } from "~/server/db";

/** Minimal animal state the ledger needs; loaded inside the caller's transaction and scope. */
export type LedgerAnimal = {
  id: string;
  tagHash: string;
  stage: TraceStage;
  chainHead: string;
  eventCount: number;
  custodianOrgId: string;
};

export const ledgerAnimalSelect = {
  id: true,
  tagHash: true,
  stage: true,
  chainHead: true,
  eventCount: true,
  custodianOrgId: true,
} satisfies Prisma.AnimalSelect;

type AppendInput = {
  type: TraceEventType;
  occurredAt: Date;
  payload: Record<string, unknown>;
  idempotencyKey: string;
  /** Skip form validation for system events (payload built by the server). */
  system?: boolean;
};

/**
 * Engine: appends one event to an animal's hash chain.
 * Receives `tx`, never opens its own transaction, performs no network I/O.
 */
export async function appendEvent(tx: Tx, viewer: Viewer, animal: LedgerAnimal, input: AppendInput) {
  const def = getDefinition(input.type);
  if (!def) throw new DomainError("VALIDATION_ERROR", 400);
  if (isTerminal(animal.stage)) throw new DomainError("TRACE_ANIMAL_CLOSED", 409);

  let payload = input.payload;
  if (!input.system) {
    if (def.system || !def.allowedStages.includes(animal.stage)) {
      throw new DomainError("TRACE_EVENT_NOT_ALLOWED", 409);
    }
    const parsed = payloadSchema(input.type).safeParse(payload);
    if (!parsed.success) {
      const codes = parsed.error.issues.map((i) => i.message).filter((m) => /^[A-Z_]+$/.test(m));
      throw new DomainError("VALIDATION_ERROR", 400, codes);
    }
    payload = parsed.data;
  }

  // Custody hand-off: receiver must exist and be of an accepted kind.
  let receiver: { id: string; kind: OrganizationKind } | null = null;
  if (transfersCustody(input.type)) {
    const receiverId = typeof payload.receiverOrganizationId === "string" ? payload.receiverOrganizationId : "";
    receiver = await tx.organization.findUnique({ where: { id: receiverId }, select: { id: true, kind: true } });
    if (!receiver) throw new DomainError("TRACE_RECEIVER_NOT_FOUND", 404);
  }

  const history = await tx.traceEvent.findMany({
    where: { animalId: animal.id },
    orderBy: { index: "asc" },
    select: { type: true, occurredAt: true, payload: true },
  });

  const { errors, flags } = evaluateRules({
    type: input.type,
    stage: animal.stage,
    occurredAt: input.occurredAt,
    payload,
    history: history.map((h) => ({
      type: h.type,
      occurredAt: h.occurredAt,
      payload: (h.payload ?? {}) as Record<string, unknown>,
    })),
    ...(receiver
      ? {
          receiverKind: receiver.kind,
          receiverIsCustodian: receiver.id === animal.custodianOrgId,
          acceptedReceiverKinds: acceptedReceiverKinds(input.type, animal.stage),
        }
      : {}),
  });
  if (errors.length > 0) throw new DomainError("TRACE_RULE_VIOLATION", 422, errors);

  const stageAfter = nextStage(input.type, animal.stage, { receiverKind: receiver?.kind });
  const custodianAfter = receiver?.id ?? animal.custodianOrgId;
  const index = animal.eventCount;

  const hash = await eventHashOf({
    tagHash: animal.tagHash,
    index,
    type: input.type,
    stage: animal.stage,
    nextStage: stageAfter,
    occurredAt: input.occurredAt.toISOString(),
    organizationId: viewer.organizationId,
    custodianOrgId: custodianAfter,
    payload,
  });
  const head = await chainHead(animal.chainHead, hash);

  // Optimistic guard on the chain position; Serializable isolation backs it up.
  const moved = await tx.animal.updateMany({
    where: { id: animal.id, eventCount: index, chainHead: animal.chainHead },
    data: {
      eventCount: index + 1,
      chainHead: head,
      stage: stageAfter,
      custodianOrgId: custodianAfter,
      anchorStatus: "PENDING",
    },
  });
  if (moved.count === 0) throw new DomainError("TRACE_CONCURRENT_MODIFICATION", 409);

  const event = await tx.traceEvent.create({
    data: {
      animalId: animal.id,
      index,
      type: input.type,
      stage: animal.stage,
      nextStage: stageAfter,
      payload: payload as Prisma.InputJsonObject,
      occurredAt: input.occurredAt,
      hash,
      prevHead: animal.chainHead,
      head,
      flags,
      organizationId: viewer.organizationId,
      organizationName: viewer.organizationName,
      recordedById: viewer.userId,
      recordedByName: viewer.name,
      custodianOrgId: custodianAfter,
      idempotencyKey: input.idempotencyKey,
    },
    select: { id: true },
  });

  if (input.type === "PACKAGING") {
    await tx.package.create({
      data: {
        code: packageCode(),
        animalId: animal.id,
        eventId: event.id,
        cut: String(payload.cut),
        weightKg: String(payload.weightKg),
        units: Number(payload.units),
        packedAt: input.occurredAt,
        expiresAt: new Date(`${String(payload.expiresAt)}T00:00:00Z`),
      },
    });
  }

  return event.id;
}

const CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Public QR code for a package: TL-XXXX-XXXX (31^8 ≈ 8.5e11). */
export function packageCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const chars = Array.from(bytes, (b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
  return `TL-${chars.slice(0, 4)}-${chars.slice(4)}`;
}
