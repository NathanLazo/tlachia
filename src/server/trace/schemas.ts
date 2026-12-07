import { z } from "zod";
import { isDateKey } from "~/lib/date-key";
import { TRACE_EVENT_TYPES, TRACE_MODULES } from "~/lib/trace/forms";
import { EAR_TAG_PATTERN, normalizeEarTag } from "~/lib/trace/normalize";
import { TRACE_STAGES } from "~/lib/trace/stages";

export const PAGE_SIZES = [10, 25, 50, 100] as const;

const pagination = {
  page: z.number().int().min(1).default(1),
  pageSize: z.number().int().min(1).max(100).default(25),
};

const search = z.string().trim().max(80).optional();

export const idSchema = z.object({ id: z.string().cuid() });

export const animalListSchema = z.object({
  ...pagination,
  q: search,
  stage: z.enum(TRACE_STAGES).optional(),
  anchor: z.enum(["PENDING", "ANCHORED", "FAILED", "SKIPPED"]).optional(),
});

export const earTagSchema = z
  .string()
  .transform(normalizeEarTag)
  .refine((v) => EAR_TAG_PATTERN.test(v), "INVALID_EAR_TAG");

export const animalCreateSchema = z.object({
  earTag: earTagSchema,
  breed: z.string().trim().min(2).max(60),
  sex: z.enum(["MALE", "FEMALE"]),
  birthDate: z
    .string()
    .refine(isDateKey, "INVALID_DATE")
    .refine((v) => v <= new Date().toISOString().slice(0, 10), "FUTURE_DATE"),
  photoUrl: z.string().url().max(500).optional(),
  idempotencyKey: z.string().uuid(),
});

export const eventCreateSchema = z.object({
  animalId: z.string().cuid(),
  type: z.enum(TRACE_EVENT_TYPES),
  occurredAt: z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), "INVALID_DATETIME")
    .refine((v) => Date.parse(v) <= Date.now() + 5 * 60_000, "FUTURE_DATETIME"),
  payload: z.record(z.string(), z.unknown()),
  idempotencyKey: z.string().uuid(),
});

export const eventListSchema = z.object({
  ...pagination,
  q: search,
  module: z.enum(TRACE_MODULES).optional(),
  flagged: z.boolean().optional(),
  anchor: z.enum(["PENDING", "ANCHORED", "FAILED", "SKIPPED"]).optional(),
});

export const publicTraceSchema = z.object({ code: z.string().trim().min(4).max(40) });

export type AnimalListInput = z.infer<typeof animalListSchema>;
export type AnimalCreateInput = z.infer<typeof animalCreateSchema>;
export type EventCreateInput = z.infer<typeof eventCreateSchema>;
export type EventListInput = z.infer<typeof eventListSchema>;
