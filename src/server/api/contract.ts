import { Prisma } from "@prisma/client";
import { TRPCError } from "@trpc/server";

export const ERROR_CODES = [
  "UNAUTHORIZED",
  "FORBIDDEN",
  "NOT_FOUND",
  "VALIDATION_ERROR",
  "CONFLICT",
  "INTERNAL_ERROR",
  "UNKNOWN_ERROR",
] as const;

export const DOMAIN_ERROR_CODES = [
  "TRACE_EVENT_NOT_ALLOWED",
  "TRACE_RULE_VIOLATION",
  "TRACE_CONCURRENT_MODIFICATION",
  "TRACE_EAR_TAG_TAKEN",
  "TRACE_ANIMAL_CLOSED",
  "TRACE_RECEIVER_NOT_FOUND",
  "AUTH_EMAIL_TAKEN",
  "ORG_SLUG_TAKEN",
  "ORG_MEMBER_NOT_FOUND",
  "ORG_LAST_OWNER",
  "CHAIN_UNAVAILABLE",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
export type DomainErrorCode = (typeof DOMAIN_ERROR_CODES)[number];
export type AnyErrorCode = ErrorCode | DomainErrorCode;

export type TrpcResponse<TResult, TError extends string = ErrorCode> = {
  result: TResult | null;
  error: TError | ErrorCode | null;
  status: number;
  message: string;
  /** Rule codes when error = TRACE_RULE_VIOLATION (translated by the UI). */
  details?: readonly string[];
};

export const ok = <T>(result: T, message: string, status = 200): TrpcResponse<T, never> => ({
  result,
  error: null,
  status,
  message,
});

export const fail = <E extends string>(
  error: E | ErrorCode,
  status: number,
  message: string,
  details?: readonly string[],
): TrpcResponse<never, E> => ({ result: null, error, status, message, ...(details ? { details } : {}) });

export class DomainError<E extends string = DomainErrorCode> extends Error {
  constructor(
    readonly code: E,
    readonly status: number,
    readonly details?: readonly string[],
  ) {
    super(code);
  }
}

/** Converts any error into a stable code and status; never exposes internal messages, stacks or SQL. */
export function normalizeError(error: unknown): { code: string; status: number; details?: readonly string[] } {
  if (error instanceof DomainError) return { code: error.code, status: error.status, details: error.details };
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return { code: "CONFLICT", status: 409 };
    if (error.code === "P2025") return { code: "NOT_FOUND", status: 404 };
    if (error.code === "P2034") return { code: "TRACE_CONCURRENT_MODIFICATION", status: 409 };
    return { code: "INTERNAL_ERROR", status: 500 };
  }
  return { code: "UNKNOWN_ERROR", status: 500 };
}

function describe(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) return `prisma:${error.code}`;
  if (error instanceof Error) return error.name;
  return typeof error;
}

/** One procedure = one line. Framework auth errors are re-thrown. */
export async function runOperation<T>(
  scope: string,
  op: () => Promise<T>,
  message = "OK",
  status = 200,
): Promise<TrpcResponse<T, DomainErrorCode>> {
  try {
    return ok(await op(), message, status);
  } catch (error: unknown) {
    if (error instanceof TRPCError) throw error;
    const n = normalizeError(error);
    if (n.status >= 500) console.error(`[${scope}]`, describe(error));
    return fail(n.code as DomainErrorCode, n.status, "Operation failed", n.details);
  }
}
