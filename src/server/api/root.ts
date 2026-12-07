import { animalsRouter } from "./routers/animals";
import { eventsRouter } from "./routers/events";
import { organizationRouter } from "./routers/organization";
import { overviewRouter } from "./routers/overview";
import { publicRouter } from "./routers/public";
import { createCallerFactory, createTRPCRouter } from "./trpc";

export const appRouter = createTRPCRouter({
  animals: animalsRouter,
  events: eventsRouter,
  overview: overviewRouter,
  organization: organizationRouter,
  public: publicRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
