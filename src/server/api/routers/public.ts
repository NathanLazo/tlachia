import { z } from "zod";
import { contactSchema, createContactMessage, newsletterSchema, subscribeNewsletter } from "~/server/marketing/contact";
import { getOnChainState, getPublicTrace } from "~/server/trace/public-trace";
import { publicTraceSchema } from "~/server/trace/schemas";
import { runOperation } from "../contract";
import { createTRPCRouter, publicProcedure } from "../trpc";

export const publicRouter = createTRPCRouter({
  trace: publicProcedure
    .input(publicTraceSchema)
    .query(({ ctx, input }) => runOperation("public.trace", () => getPublicTrace(ctx.db, input.code))),
  onChain: publicProcedure
    .input(z.object({ tagHash: z.string().length(64) }))
    .query(({ input }) => runOperation("public.onChain", () => getOnChainState(input.tagHash))),
  contact: publicProcedure
    .input(contactSchema)
    .mutation(({ ctx, input }) => runOperation("public.contact", () => createContactMessage(ctx.db, input), "Sent", 201)),
  newsletter: publicProcedure
    .input(newsletterSchema)
    .mutation(({ ctx, input }) => runOperation("public.newsletter", () => subscribeNewsletter(ctx.db, input))),
});
