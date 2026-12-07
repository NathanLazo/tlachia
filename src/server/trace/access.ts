import "server-only";
import type { Prisma } from "@prisma/client";
import { DomainError } from "~/server/api/contract";
import type { Viewer } from "~/server/auth/viewer";

/**
 * Row scope for animals — the single place that decides visibility.
 *  - read: current custodian, origin ranch, or any organization that recorded
 *    an event (history stays visible after hand-off). Regulators read all.
 *  - write: only the current custodian.
 */
export function animalReadScope(viewer: Viewer): Prisma.AnimalWhereInput {
  if (viewer.organizationKind === "REGULATOR") return {};
  const org = viewer.organizationId;
  return {
    OR: [{ custodianOrgId: org }, { originOrgId: org }, { events: { some: { organizationId: org } } }],
  };
}

export function animalWriteScope(viewer: Viewer): Prisma.AnimalWhereInput {
  return { custodianOrgId: viewer.organizationId };
}

export function eventReadScope(viewer: Viewer): Prisma.TraceEventWhereInput {
  if (viewer.organizationKind === "REGULATOR") return {};
  return { animal: animalReadScope(viewer) };
}

/** Out-of-scope rows answer 404, never 403. */
export const notFound = () => new DomainError("NOT_FOUND", 404);
