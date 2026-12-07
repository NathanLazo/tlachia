import "server-only";
import type { Prisma } from "@prisma/client";
import { EVENT_DEFINITIONS } from "~/lib/trace/forms";
import { DomainError } from "~/server/api/contract";
import type { Viewer } from "~/server/auth/viewer";
import type { Db, DbOrTx } from "~/server/db";
import { animalReadScope, animalWriteScope, eventReadScope, notFound } from "./access";
import { appendEvent, ledgerAnimalSelect } from "./ledger";
import type { EventCreateInput, EventListInput } from "./schemas";
import { eventSelect, serializeEvent, type EventDto, type Paged } from "./serializers";
import { serializable } from "./tx";

export async function listAnimalEvents(db: DbOrTx, viewer: Viewer, animalId: string): Promise<EventDto[]> {
  const animal = await db.animal.findFirst({ where: { AND: [{ id: animalId }, animalReadScope(viewer)] }, select: { id: true } });
  if (!animal) throw notFound();
  const rows = await db.traceEvent.findMany({ where: { animalId }, orderBy: { index: "desc" }, select: eventSelect });
  return rows.map(serializeEvent);
}

export async function listEvents(db: DbOrTx, viewer: Viewer, input: EventListInput): Promise<Paged<EventDto>> {
  const types = input.module
    ? EVENT_DEFINITIONS.filter((d) => d.module === input.module).map((d) => d.type)
    : undefined;
  const where: Prisma.TraceEventWhereInput = {
    AND: [
      eventReadScope(viewer),
      types ? { type: { in: types } } : {},
      input.flagged ? { NOT: { flags: { isEmpty: true } } } : {},
      input.anchor ? { anchorStatus: input.anchor } : {},
      input.q
        ? {
            OR: [
              { animal: { earTag: { contains: input.q.toUpperCase() } } },
              { hash: { startsWith: input.q.toLowerCase() } },
              { organizationName: { contains: input.q, mode: "insensitive" } },
            ],
          }
        : {},
    ],
  };
  const [total, rows] = await Promise.all([
    db.traceEvent.count({ where }),
    db.traceEvent.findMany({
      where,
      orderBy: { occurredAt: "desc" },
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize,
      select: eventSelect,
    }),
  ]);
  return { items: rows.map(serializeEvent), total, page: input.page, pageSize: input.pageSize };
}

/** Records a trace event. Idempotent per `idempotencyKey` (client uuid per attempt). */
export async function recordEvent(db: Db, viewer: Viewer, input: EventCreateInput): Promise<EventDto> {
  const id = await serializable(db, async (tx) => {
    const replay = await tx.traceEvent.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      select: { id: true, animalId: true, type: true },
    });
    if (replay) {
      if (replay.animalId !== input.animalId || replay.type !== input.type) throw new DomainError("CONFLICT", 409);
      return replay.id;
    }
    const animal = await tx.animal.findFirst({
      where: { AND: [{ id: input.animalId }, animalWriteScope(viewer)] },
      select: ledgerAnimalSelect,
    });
    if (!animal) throw notFound();
    return appendEvent(tx, viewer, animal, {
      type: input.type,
      occurredAt: new Date(input.occurredAt),
      payload: input.payload,
      idempotencyKey: input.idempotencyKey,
    });
  });
  const row = await db.traceEvent.findUniqueOrThrow({ where: { id }, select: eventSelect });
  return serializeEvent(row);
}
