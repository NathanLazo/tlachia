import "server-only";
import type { Prisma } from "@prisma/client";
import { genesisHead, tagHashOf } from "~/lib/trace/hash";
import { normalizeEarTag } from "~/lib/trace/normalize";
import { DomainError } from "~/server/api/contract";
import type { Viewer } from "~/server/auth/viewer";
import type { Db, DbOrTx } from "~/server/db";
import { animalReadScope, notFound } from "./access";
import { appendEvent, ledgerAnimalSelect } from "./ledger";
import type { AnimalCreateInput, AnimalListInput } from "./schemas";
import {
  animalDetailSelect,
  animalListSelect,
  serializeAnimal,
  serializeAnimalDetail,
  type AnimalDto,
  type Paged,
} from "./serializers";
import { serializable } from "./tx";

export async function listAnimals(db: DbOrTx, viewer: Viewer, input: AnimalListInput): Promise<Paged<AnimalDto>> {
  const q = input.q ? normalizeEarTag(input.q) : undefined;
  const where: Prisma.AnimalWhereInput = {
    AND: [
      animalReadScope(viewer),
      input.stage ? { stage: input.stage } : {},
      input.anchor ? { anchorStatus: input.anchor } : {},
      input.q
        ? { OR: [{ earTag: { contains: q } }, { breed: { contains: input.q, mode: "insensitive" } }] }
        : {},
    ],
  };
  const [total, rows] = await Promise.all([
    db.animal.count({ where }),
    db.animal.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: animalListSelect,
    }),
  ]);
  return { items: rows.map(serializeAnimal), total, page: input.page, pageSize: input.pageSize };
}

export async function getAnimal(db: DbOrTx, viewer: Viewer, id: string) {
  const row = await db.animal.findFirst({ where: { AND: [{ id }, animalReadScope(viewer)] }, select: animalDetailSelect });
  if (!row) throw notFound();
  return {
    ...serializeAnimalDetail(row),
    canWrite: row.custodianOrg.id === viewer.organizationId && viewer.role !== "AUDITOR",
  };
}

/** Registers an animal ("Alta") and writes its genesis event in the same transaction. */
export async function createAnimal(db: Db, viewer: Viewer, input: AnimalCreateInput) {
  const earTag = normalizeEarTag(input.earTag);
  const tagHash = await tagHashOf(earTag);
  const genesis = await genesisHead(tagHash);

  return serializable(db, async (tx) => {
    const replay = await tx.traceEvent.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { animalId: true, type: true },
    });
    if (replay) {
      if (replay.type !== "ANIMAL_REGISTERED") throw new DomainError("CONFLICT", 409);
      return { id: replay.animalId };
    }
    const taken = await tx.animal.findUnique({ where: { earTag }, select: { id: true } });
    if (taken) throw new DomainError("TRACE_EAR_TAG_TAKEN", 409);

    const animal = await tx.animal.create({
      data: {
        earTag,
        tagHash,
        breed: input.breed,
        sex: input.sex,
        birthDate: new Date(`${input.birthDate}T00:00:00Z`),
        photoUrl: input.photoUrl,
        chainHead: genesis,
        originOrgId: viewer.organizationId,
        custodianOrgId: viewer.organizationId,
        registeredById: viewer.userId,
      },
      select: ledgerAnimalSelect,
    });

    await appendEvent(tx, viewer, animal, {
      type: "ANIMAL_REGISTERED",
      occurredAt: new Date(),
      payload: { earTag, breed: input.breed, sex: input.sex, birthDate: input.birthDate },
      idempotencyKey: input.idempotencyKey,
      system: true,
    });
    return { id: animal.id };
  });
}
