import { getOverview } from "~/server/trace/overview";
import { runOperation } from "../contract";
import { createTRPCRouter, memberProcedure } from "../trpc";

export const overviewRouter = createTRPCRouter({
  analytics: memberProcedure.query(({ ctx }) => runOperation("overview.analytics", () => getOverview(ctx.db, ctx.viewer))),
});
