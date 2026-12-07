import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { auth } from "~/server/auth";
import { MANAGE_ROLES, resolveViewer, WRITE_ROLES, type Viewer } from "~/server/auth/viewer";
import { db } from "~/server/db";

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const session = await auth();
  return { db, session, ...opts };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: { ...shape.data, zodError: error.cause instanceof ZodError ? true : null },
  }),
});

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;

export const publicProcedure = t.procedure;

/** Authenticated user (may not belong to an organization yet). */
export const userProcedure = t.procedure.use(({ ctx, next }) => {
  const userId = ctx.session?.user?.id;
  if (!userId) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { userId } });
});

/** Member of an organization. The viewer is resolved server-side, never from input. */
export const memberProcedure = userProcedure.use(async ({ ctx, next }) => {
  const viewer = await resolveViewer(ctx.db, ctx.userId);
  if (!viewer) throw new TRPCError({ code: "FORBIDDEN" });
  return next({ ctx: { viewer } });
});

const requireRole = (roles: readonly Viewer["role"][]) =>
  memberProcedure.use(({ ctx, next }) => {
    if (!roles.includes(ctx.viewer.role)) throw new TRPCError({ code: "FORBIDDEN" });
    return next();
  });

/** May record trace events (excludes AUDITOR). */
export const writerProcedure = requireRole(WRITE_ROLES);
/** May manage the organization (OWNER, ADMIN). */
export const managerProcedure = requireRole(MANAGE_ROLES);
