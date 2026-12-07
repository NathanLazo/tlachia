import "server-only";
import { toDateKey } from "~/lib/date-key";
import { publicPayload } from "~/lib/trace/forms";
import { normalizeEarTag } from "~/lib/trace/normalize";
import type { TraceStage } from "~/lib/trace/stages";
import { DomainError } from "~/server/api/contract";
import { explorerTxUrl, pda } from "~/server/chain/program";
import { chainEnabled, readAsset } from "~/server/chain/relayer";
import type { DbOrTx } from "~/server/db";

/** Consumer view by package QR (TL-XXXX-XXXX) or ear tag. Private fields are stripped. */
export async function getPublicTrace(db: DbOrTx, rawCode: string) {
  const code = rawCode.trim().toUpperCase();
  const pkg = code.startsWith("TL-")
    ? await db.package.findUnique({
        where: { code },
        select: { code: true, cut: true, weightKg: true, units: true, packedAt: true, expiresAt: true, animalId: true },
      })
    : null;

  const animal = await db.animal.findFirst({
    where: pkg ? { id: pkg.animalId } : { earTag: normalizeEarTag(code) },
    select: {
      earTag: true,
      tagHash: true,
      breed: true,
      sex: true,
      birthDate: true,
      stage: true,
      chainHead: true,
      eventCount: true,
      originOrg: { select: { name: true, state: true, country: true } },
      events: {
        orderBy: { index: "asc" },
        select: {
          index: true,
          type: true,
          stage: true,
          occurredAt: true,
          organizationName: true,
          payload: true,
          flags: true,
          hash: true,
          head: true,
          anchorStatus: true,
          anchorTx: true,
        },
      },
    },
  });
  if (!animal) throw new DomainError("NOT_FOUND", 404);

  return {
    package: pkg
      ? {
          code: pkg.code,
          cut: pkg.cut,
          weightKg: pkg.weightKg.toFixed(3),
          units: pkg.units,
          packedAt: pkg.packedAt.toISOString(),
          expiresAt: toDateKey(pkg.expiresAt),
        }
      : null,
    animal: {
      earTag: animal.earTag,
      tagHash: animal.tagHash,
      breed: animal.breed,
      sex: animal.sex,
      birthDate: toDateKey(animal.birthDate),
      stage: animal.stage as TraceStage,
      chainHead: animal.chainHead,
      eventCount: animal.eventCount,
      origin: animal.originOrg,
      assetAddress: (await pda.asset(animal.tagHash)).toBase58(),
    },
    events: animal.events.map((e) => {
      const payload = (e.payload ?? {}) as Record<string, unknown>;
      return {
        index: e.index,
        type: e.type,
        stage: e.stage as TraceStage,
        occurredAt: e.occurredAt.toISOString(),
        organizationName: e.organizationName,
        payload: e.type === "ANIMAL_REGISTERED" ? payload : publicPayload(e.type, payload),
        flags: e.flags,
        hash: e.hash,
        head: e.head,
        anchorStatus: e.anchorStatus,
        explorerUrl: e.anchorTx ? explorerTxUrl(e.anchorTx) : null,
      };
    }),
  };
}

/** Reads the on-chain head. The browser replays the public hash list and compares. */
export async function getOnChainState(tagHash: string) {
  if (!/^[0-9a-f]{64}$/.test(tagHash)) throw new DomainError("VALIDATION_ERROR", 400);
  if (!chainEnabled()) throw new DomainError("CHAIN_UNAVAILABLE", 503);
  const asset = await readAsset(tagHash);
  return asset ? { head: asset.head, eventCount: asset.eventCount, stage: asset.stage, address: asset.address, updatedAt: asset.updatedAt } : null;
}
