"use client";

import { useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { usePathname, useRouter } from "~/i18n/navigation";

/** Filters and pagination live in the URL. Any filter change resets to page 1. */
export function useUrlState<K extends string>(keys: readonly K[]) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const values = Object.fromEntries(keys.map((k) => [k, params.get(k) ?? undefined])) as Record<K, string | undefined>;
  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const pageSize = [10, 25, 50, 100].includes(Number(params.get("size"))) ? Number(params.get("size")) : 25;

  const write = useCallback(
    (patch: Record<string, string | undefined>, resetPage: boolean) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v === undefined || v === "") next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.delete("page");
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  return {
    values,
    page,
    pageSize,
    set: useCallback((k: K, v: string | undefined) => write({ [k]: v }, true), [write]),
    setPage: useCallback((p: number) => write({ page: p > 1 ? String(p) : undefined }, false), [write]),
    setPageSize: useCallback((s: number) => write({ size: String(s) }, true), [write]),
  };
}
