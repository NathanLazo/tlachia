import type { AnyErrorCode, TrpcResponse } from "~/server/api/contract";

type QueryLike<T> = {
  data: TrpcResponse<T, string> | undefined;
  error: { data?: { code?: string } | null } | null;
  isPending: boolean;
};

export type Envelope<T> =
  | { status: "pending" }
  | { status: "error"; code: AnyErrorCode; details: readonly string[] }
  | { status: "success"; data: T };

const TRANSPORT: Record<string, AnyErrorCode> = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "VALIDATION_ERROR",
  CONFLICT: "CONFLICT",
};

/** Single error channel: domain envelope errors and transport errors become codes. */
export function unwrapEnvelope<T>(q: QueryLike<T>): Envelope<T> {
  if (q.isPending) return { status: "pending" };
  if (q.error) return { status: "error", code: TRANSPORT[q.error.data?.code ?? ""] ?? "UNKNOWN_ERROR", details: [] };
  const res = q.data;
  if (!res) return { status: "pending" };
  if (res.error || res.result === null) {
    return { status: "error", code: (res.error ?? "UNKNOWN_ERROR") as AnyErrorCode, details: res.details ?? [] };
  }
  return { status: "success", data: res.result };
}

/** Same mapping for a mutation result or thrown transport error. */
export function mutationCode(input: { error?: string | null } | { data?: { code?: string } | null } | unknown): AnyErrorCode {
  if (input && typeof input === "object") {
    if ("error" in input && typeof input.error === "string") return input.error as AnyErrorCode;
    if ("data" in input && input.data && typeof input.data === "object" && "code" in input.data) {
      return TRANSPORT[String(input.data.code)] ?? "UNKNOWN_ERROR";
    }
  }
  return "UNKNOWN_ERROR";
}
