import { after } from "next/server";
import { anchorPending } from "~/server/chain/anchor-worker";
import { listEvents, recordEvent } from "~/server/trace/events";
import { eventCreateSchema, eventListSchema } from "~/server/trace/schemas";
import { runOperation } from "../contract";
import { createTRPCRouter, memberProcedure, writerProcedure } from "../trpc";

export const eventsRouter = createTRPCRouter({
  list: memberProcedure
    .input(eventListSchema)
    .query(({ ctx, input }) => runOperation("events.list", () => listEvents(ctx.db, ctx.viewer, input))),
  create: writerProcedure.input(eventCreateSchema).mutation(async ({ ctx, input }) => {
    const res = await runOperation("events.create", () => recordEvent(ctx.db, ctx.viewer, input), "Recorded", 201);
    // Anchor after the response; never inside the business transaction.
    if (res.result) after(() => anchorPending(ctx.db, 5).then(() => undefined));
    return res;
  }),
});
