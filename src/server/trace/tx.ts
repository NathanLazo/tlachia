import "server-only";
import { Prisma } from "@prisma/client";
import { DomainError } from "~/server/api/contract";
import type { Db, Tx } from "~/server/db";

const RETRYABLE = new Set(["P2034"]);
const MAX_ATTEMPTS = 3;

function isRetryable(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return RETRYABLE.has(error.code);
  if (error instanceof Error) return /40001|40P01|could not serialize/i.test(error.message);
  return false;
}

/** Serializable transaction with bounded retry for contended writes (hash chain per animal). */
export async function serializable<T>(db: Db, fn: (tx: Tx) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await db.$transaction(fn, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        timeout: 10_000,
      });
    } catch (error: unknown) {
      if (!isRetryable(error)) throw error;
      if (attempt >= MAX_ATTEMPTS) throw new DomainError("TRACE_CONCURRENT_MODIFICATION", 409);
      await new Promise((r) => setTimeout(r, 40 * 2 ** attempt + Math.random() * 40));
    }
  }
}
