import "server-only";
import { type Prisma } from "@prisma/client";
import { toDateKey } from "~/lib/date-key";
import type { TraceStage } from "~/lib/trace/stages";

export const animalListSelect = {
  id: true,
  earTag: true,
  breed: true,
  sex: true,
  birthDate: true,
  stage: true,
  eventCount: true,
  anchorStatus: true,
  updatedAt: true,
  custodianOrg: { select: { id: true, name: true, kind: true } },
} satisfies Prisma.AnimalSelect;

export const animalDetailSelect = {
  ...animalListSelect,
  tagHash: true,
  chainHead: true,
  photoUrl: true,
  anchorTx: true,
  createdAt: true,
  originOrg: { select: { id: true, name: true, kind: true } },
  packages: {
    orderBy: { packedAt: "desc" },
    select: { code: true, cut: true, weightKg: true, units: true, packedAt: true, expiresAt: true },
  },
} satisfies Prisma.AnimalSelect;

export const eventSelect = {
  id: true,
  animalId: true,
  index: true,
  type: true,
  stage: true,
  nextStage: true,
  payload: true,
  occurredAt: true,
  hash: true,
  prevHead: true,
  head: true,
  flags: true,
  organizationName: true,
  recordedByName: true,
  anchorStatus: true,
  anchorTx: true,
  anchorSlot: true,
  anchoredAt: true,
  createdAt: true,
  animal: { select: { earTag: true } },
} satisfies Prisma.TraceEventSelect;

type AnimalListRow = Prisma.AnimalGetPayload<{ select: typeof animalListSelect }>;
type AnimalDetailRow = Prisma.AnimalGetPayload<{ select: typeof animalDetailSelect }>;
type EventRow = Prisma.TraceEventGetPayload<{ select: typeof eventSelect }>;

const asRecord = (v: Prisma.JsonValue): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};

export function serializeAnimal(row: AnimalListRow) {
  return {
    id: row.id,
    earTag: row.earTag,
    breed: row.breed,
    sex: row.sex,
    birthDate: toDateKey(row.birthDate),
    stage: row.stage as TraceStage,
    eventCount: row.eventCount,
    anchorStatus: row.anchorStatus,
    custodian: row.custodianOrg,
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function serializeAnimalDetail(row: AnimalDetailRow) {
  return {
    ...serializeAnimal(row),
    tagHash: row.tagHash,
    chainHead: row.chainHead,
    photoUrl: row.photoUrl,
    anchorTx: row.anchorTx,
    createdAt: row.createdAt.toISOString(),
    origin: row.originOrg,
    packages: row.packages.map((p) => ({
      code: p.code,
      cut: p.cut,
      weightKg: p.weightKg.toFixed(3),
      units: p.units,
      packedAt: p.packedAt.toISOString(),
      expiresAt: toDateKey(p.expiresAt),
    })),
  };
}

export function serializeEvent(row: EventRow) {
  return {
    id: row.id,
    animalId: row.animalId,
    earTag: row.animal.earTag,
    index: row.index,
    type: row.type,
    stage: row.stage as TraceStage,
    nextStage: row.nextStage as TraceStage,
    payload: asRecord(row.payload),
    occurredAt: row.occurredAt.toISOString(),
    hash: row.hash,
    prevHead: row.prevHead,
    head: row.head,
    flags: row.flags,
    organizationName: row.organizationName,
    recordedByName: row.recordedByName,
    anchorStatus: row.anchorStatus,
    anchorTx: row.anchorTx,
    anchorSlot: row.anchorSlot?.toString() ?? null,
    anchoredAt: row.anchoredAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

export type AnimalDto = ReturnType<typeof serializeAnimal>;
export type AnimalDetailDto = ReturnType<typeof serializeAnimalDetail>;
export type EventDto = ReturnType<typeof serializeEvent>;

export type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };
