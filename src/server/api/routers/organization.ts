import {
  addMember,
  addMemberSchema,
  directorySchema,
  getMyOrganization,
  listDirectory,
  removeMember,
  signUp,
  signUpSchema,
  updateMemberRole,
  updateMemberSchema,
} from "~/server/org/organizations";
import { idSchema } from "~/server/trace/schemas";
import { runOperation } from "../contract";
import { createTRPCRouter, managerProcedure, memberProcedure, publicProcedure } from "../trpc";

export const organizationRouter = createTRPCRouter({
  signUp: publicProcedure
    .input(signUpSchema)
    .mutation(({ ctx, input }) => runOperation("org.signUp", () => signUp(ctx.db, input), "Created", 201)),
  mine: memberProcedure.query(({ ctx }) => runOperation("org.mine", () => getMyOrganization(ctx.db, ctx.viewer))),
  directory: memberProcedure
    .input(directorySchema)
    .query(({ ctx, input }) => runOperation("org.directory", () => listDirectory(ctx.db, ctx.viewer, input))),
  addMember: managerProcedure
    .input(addMemberSchema)
    .mutation(({ ctx, input }) => runOperation("org.addMember", () => addMember(ctx.db, ctx.viewer, input), "Added", 201)),
  updateMember: managerProcedure
    .input(updateMemberSchema)
    .mutation(({ ctx, input }) => runOperation("org.updateMember", () => updateMemberRole(ctx.db, ctx.viewer, input))),
  removeMember: managerProcedure
    .input(idSchema)
    .mutation(({ ctx, input }) => runOperation("org.removeMember", () => removeMember(ctx.db, ctx.viewer, input.id))),
});
