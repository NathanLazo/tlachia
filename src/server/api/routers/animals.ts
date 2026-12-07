import { after } from "next/server";
import { createAnimal, getAnimal, listAnimals } from "~/server/trace/animals";
import { listAnimalEvents } from "~/server/trace/events";
import { animalCreateSchema, animalListSchema, idSchema } from "~/server/trace/schemas";
import { anchorPending } from "~/server/chain/anchor-worker";
import { runOperation } from "../contract";
import { createTRPCRouter, memberProcedure, writerProcedure } from "../trpc";

export const animalsRouter = createTRPCRouter({
  list: memberProcedure
    .input(animalListSchema)
    .query(({ ctx, input }) => runOperation("animals.list", () => listAnimals(ctx.db, ctx.viewer, input))),
  byId: memberProcedure
    .input(idSchema)
    .query(({ ctx, input }) => runOperation("animals.byId", () => getAnimal(ctx.db, ctx.viewer, input.id))),
  events: memberProcedure
    .input(idSchema)
    .query(({ ctx, input }) => runOperation("animals.events", () => listAnimalEvents(ctx.db, ctx.viewer, input.id))),
  create: writerProcedure.input(animalCreateSchema).mutation(async ({ ctx, input }) => {
    const res = await runOperation("animals.create", () => createAnimal(ctx.db, ctx.viewer, input), "Created", 201);
    if (res.result) after(() => anchorPending(ctx.db, 5).then(() => undefined));
    return res;
  }),
});
