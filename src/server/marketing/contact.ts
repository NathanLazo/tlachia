import "server-only";
import { z } from "zod";
import type { DbOrTx } from "~/server/db";

export const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(160),
  phone: z.string().trim().max(30).optional(),
  country: z.string().trim().max(60).optional(),
  message: z.string().trim().min(10).max(4000),
  acceptedTerms: z.literal(true),
});

export const newsletterSchema = z.object({ email: z.string().trim().toLowerCase().email().max(160) });

export async function createContactMessage(db: DbOrTx, input: z.infer<typeof contactSchema>) {
  return db.contactMessage.create({ data: input, select: { id: true } });
}

/** Idempotent by email. */
export async function subscribeNewsletter(db: DbOrTx, input: z.infer<typeof newsletterSchema>) {
  await db.newsletterSubscriber.upsert({ where: { email: input.email }, create: input, update: {}, select: { id: true } });
  return { subscribed: true as const };
}
