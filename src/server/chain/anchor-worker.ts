import "server-only";
import { orgHashOf } from "~/lib/trace/hash";
import { STAGE_CODE, type TraceStage } from "~/lib/trace/stages";
import type { Db } from "~/server/db";
import { appendEventIx, registerAssetIx } from "./program";
import { chainEnabled, readAsset, send } from "./relayer";

export type AnchorReport = { enabled: boolean; animals: number; anchored: number; failed: number };

/**
 * Outbox worker: anchors PENDING/FAILED events in chain order, one animal at a time.
 * Network I/O happens outside any DB transaction; each DB write is a short,
 * independent update. Safe to run concurrently: the program rejects any
 * out-of-order index (`IndexMismatch`) and we reconcile from the on-chain count.
 */
export async function anchorPending(db: Db, limit = 50): Promise<AnchorReport> {
  if (!chainEnabled()) return { enabled: false, animals: 0, anchored: 0, failed: 0 };

  const pending = await db.traceEvent.findMany({
    where: { anchorStatus: { in: ["PENDING", "FAILED"] } },
    orderBy: [{ createdAt: "asc" }],
    take: limit,
    select: { animalId: true },
    distinct: ["animalId"],
  });

  const report: AnchorReport = { enabled: true, animals: pending.length, anchored: 0, failed: 0 };
  for (const { animalId } of pending) {
    const r = await anchorAnimal(db, animalId);
    report.anchored += r.anchored;
    report.failed += r.failed;
  }
  return report;
}

async function anchorAnimal(db: Db, animalId: string) {
  const animal = await db.animal.findUniqueOrThrow({
    where: { id: animalId },
    select: { tagHash: true, originOrgId: true },
  });
  const events = await db.traceEvent.findMany({
    where: { animalId, anchorStatus: { in: ["PENDING", "FAILED"] } },
    orderBy: { index: "asc" },
    select: { id: true, index: true, hash: true, nextStage: true, custodianOrgId: true },
  });
  let anchored = 0;

  try {
    let onChain = await readAsset(animal.tagHash);
    if (!onChain) {
      const custodian = await orgHashOf(animal.originOrgId);
      await send(async (signer) => [await registerAssetIx(signer, animal.tagHash, custodian)]);
      onChain = await readAsset(animal.tagHash);
    }
    let count = onChain?.eventCount ?? 0;

    for (const event of events) {
      if (event.index < count) {
        // Already on-chain (a previous run crashed after sending): reconcile.
        await db.traceEvent.update({
          where: { id: event.id },
          data: { anchorStatus: "ANCHORED", anchoredAt: new Date(), anchorError: null },
        });
        anchored++;
        continue;
      }
      if (event.index > count) break; // gap: an earlier event is not anchored yet
      const custodian = await orgHashOf(event.custodianOrgId);
      const { signature, slot } = await send(async (signer) => [
        await appendEventIx(signer, {
          tagHash: animal.tagHash,
          index: event.index,
          eventHash: event.hash,
          nextStage: STAGE_CODE[event.nextStage as TraceStage],
          custodian,
        }),
      ]);
      await db.traceEvent.update({
        where: { id: event.id },
        data: {
          anchorStatus: "ANCHORED",
          anchorTx: signature,
          anchorSlot: slot === null ? null : BigInt(slot),
          anchoredAt: new Date(),
          anchorError: null,
        },
      });
      count++;
      anchored++;
    }

    const remaining = await db.traceEvent.count({ where: { animalId, anchorStatus: { not: "ANCHORED" } } });
    const last = await db.traceEvent.findFirst({
      where: { animalId, anchorTx: { not: null } },
      orderBy: { index: "desc" },
      select: { anchorTx: true },
    });
    await db.animal.update({
      where: { id: animalId },
      data: { anchorStatus: remaining === 0 ? "ANCHORED" : "PENDING", anchorTx: last?.anchorTx ?? null },
    });
    return { anchored, failed: 0 };
  } catch (error: unknown) {
    const code = error instanceof Error ? error.name.slice(0, 60) : "UNKNOWN";
    if (events.length > 0) {
      await db.traceEvent.updateMany({
        where: { animalId, anchorStatus: "PENDING" },
        data: { anchorStatus: "FAILED", anchorError: code },
      });
    }
    await db.animal.update({ where: { id: animalId }, data: { anchorStatus: "FAILED" } });
    console.error("[chain.anchor]", code);
    return { anchored, failed: 1 };
  }
}
