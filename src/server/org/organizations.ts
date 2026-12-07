import "server-only";
import type { MemberRole, OrganizationKind } from "@prisma/client";
import { z } from "zod";
import { DomainError } from "~/server/api/contract";
import { hashPassword } from "~/server/auth/password";
import type { Viewer } from "~/server/auth/viewer";
import type { Db, DbOrTx } from "~/server/db";

export const ORGANIZATION_KINDS = ["RANCH", "TRANSPORT", "SLAUGHTERHOUSE", "PACKER", "RETAIL", "REGULATOR"] as const;
export const MEMBER_ROLES = ["OWNER", "ADMIN", "OPERATOR", "AUDITOR"] as const;

export const signUpSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email().max(160),
  password: z.string().min(8).max(128),
  organizationName: z.string().trim().min(2).max(120),
  organizationKind: z.enum(ORGANIZATION_KINDS),
  registryKey: z.string().trim().max(40).optional(),
});

export const addMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(MEMBER_ROLES),
});

export const updateMemberSchema = z.object({
  membershipId: z.string().cuid(),
  role: z.enum(MEMBER_ROLES),
});

export const directorySchema = z.object({
  kinds: z.array(z.enum(ORGANIZATION_KINDS)).max(6).optional(),
  q: z.string().trim().max(60).optional(),
});

const slugify = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "org";

/** Creates user + organization + OWNER membership atomically. */
export async function signUp(db: Db, input: z.infer<typeof signUpSchema>) {
  const passwordHash = await hashPassword(input.password);
  const suffix = crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36).slice(0, 5);
  return db.$transaction(async (tx) => {
    const exists = await tx.user.findUnique({ where: { email: input.email }, select: { id: true } });
    if (exists) throw new DomainError("AUTH_EMAIL_TAKEN", 409);
    const org = await tx.organization.create({
      data: {
        name: input.organizationName,
        slug: `${slugify(input.organizationName)}-${suffix}`,
        kind: input.organizationKind,
        registryKey: input.registryKey,
      },
      select: { id: true },
    });
    const user = await tx.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash,
        activeOrganizationId: org.id,
        memberships: { create: { organizationId: org.id, role: "OWNER" } },
      },
      select: { id: true },
    });
    return { userId: user.id };
  });
}

export async function getMyOrganization(db: DbOrTx, viewer: Viewer) {
  const org = await db.organization.findUniqueOrThrow({
    where: { id: viewer.organizationId },
    select: {
      id: true,
      name: true,
      slug: true,
      kind: true,
      registryKey: true,
      state: true,
      country: true,
      memberships: {
        orderBy: { createdAt: "asc" },
        select: { id: true, role: true, createdAt: true, user: { select: { id: true, name: true, email: true } } },
      },
    },
  });
  return {
    ...org,
    viewerRole: viewer.role,
    memberships: org.memberships.map((m) => ({
      id: m.id,
      role: m.role,
      createdAt: m.createdAt.toISOString(),
      user: m.user,
      isViewer: m.user.id === viewer.userId,
    })),
  };
}

/** Supply-chain partners a custodian may hand animals to. */
export async function listDirectory(db: DbOrTx, viewer: Viewer, input: z.infer<typeof directorySchema>) {
  return db.organization.findMany({
    where: {
      id: { not: viewer.organizationId },
      ...(input.kinds?.length ? { kind: { in: input.kinds as OrganizationKind[] } } : {}),
      ...(input.q ? { name: { contains: input.q, mode: "insensitive" } } : {}),
    },
    orderBy: { name: "asc" },
    take: 50,
    select: { id: true, name: true, kind: true, state: true },
  });
}

export async function addMember(db: Db, viewer: Viewer, input: z.infer<typeof addMemberSchema>) {
  if (input.role === "OWNER" && viewer.role !== "OWNER") throw new DomainError("FORBIDDEN", 403);
  const user = await db.user.findUnique({ where: { email: input.email }, select: { id: true } });
  if (!user) throw new DomainError("ORG_MEMBER_NOT_FOUND", 404);
  const m = await db.membership.create({
    data: { userId: user.id, organizationId: viewer.organizationId, role: input.role },
    select: { id: true },
  });
  return m;
}

export async function updateMemberRole(db: Db, viewer: Viewer, input: z.infer<typeof updateMemberSchema>) {
  return db.$transaction(async (tx) => {
    const m = await tx.membership.findFirst({
      where: { id: input.membershipId, organizationId: viewer.organizationId },
      select: { id: true, role: true },
    });
    if (!m) throw new DomainError("NOT_FOUND", 404);
    const touchesOwner = m.role === "OWNER" || input.role === "OWNER";
    if (touchesOwner && viewer.role !== "OWNER") throw new DomainError("FORBIDDEN", 403);
    if (m.role === "OWNER" && input.role !== "OWNER") await assertAnotherOwner(tx, viewer.organizationId);
    return tx.membership.update({ where: { id: m.id }, data: { role: input.role as MemberRole }, select: { id: true } });
  });
}

export async function removeMember(db: Db, viewer: Viewer, membershipId: string) {
  return db.$transaction(async (tx) => {
    const m = await tx.membership.findFirst({
      where: { id: membershipId, organizationId: viewer.organizationId },
      select: { id: true, role: true },
    });
    if (!m) throw new DomainError("NOT_FOUND", 404);
    if (m.role === "OWNER") {
      if (viewer.role !== "OWNER") throw new DomainError("FORBIDDEN", 403);
      await assertAnotherOwner(tx, viewer.organizationId);
    }
    await tx.membership.delete({ where: { id: m.id } });
    return { id: m.id };
  });
}

async function assertAnotherOwner(tx: DbOrTx, organizationId: string) {
  const owners = await tx.membership.count({ where: { organizationId, role: "OWNER" } });
  if (owners <= 1) throw new DomainError("ORG_LAST_OWNER", 409);
}
