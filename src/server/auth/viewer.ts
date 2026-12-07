import "server-only";
import type { MemberRole, OrganizationKind } from "@prisma/client";
import type { DbOrTx } from "~/server/db";

export type Viewer = {
  userId: string;
  name: string;
  organizationId: string;
  organizationName: string;
  organizationKind: OrganizationKind;
  role: MemberRole;
};

/**
 * Resolves the acting organization from the DB on every request (never from
 * client input), so revoked memberships take effect immediately.
 */
export async function resolveViewer(db: DbOrTx, userId: string): Promise<Viewer | null> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: {
      name: true,
      activeOrganizationId: true,
      memberships: {
        orderBy: { createdAt: "asc" },
        select: { role: true, organization: { select: { id: true, name: true, kind: true } } },
      },
    },
  });
  if (!user || user.memberships.length === 0) return null;
  const membership =
    user.memberships.find((m) => m.organization.id === user.activeOrganizationId) ?? user.memberships[0];
  if (!membership) return null;
  return {
    userId,
    name: user.name,
    organizationId: membership.organization.id,
    organizationName: membership.organization.name,
    organizationKind: membership.organization.kind,
    role: membership.role,
  };
}

export const WRITE_ROLES: readonly MemberRole[] = ["OWNER", "ADMIN", "OPERATOR"];
export const MANAGE_ROLES: readonly MemberRole[] = ["OWNER", "ADMIN"];
