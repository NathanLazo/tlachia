"use client";

import { Check, Loader2, ShieldCheck, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { cn } from "~/lib/cn";
import { unwrapEnvelope } from "~/lib/envelope";
import { replayChain } from "~/lib/trace/hash";
import { api } from "~/trpc/react";
import { HashChip } from "./hash-chip";

type CheckState = "pending" | "ok" | "fail" | "skip";

/**
 * Trust-minimized verification, done in the browser:
 *  1. replay sha256 chain from the public event hashes;
 *  2. compare with the head stored off-chain;
 *  3. compare with the head stored in the Solana `Asset` account (prefix of N anchored events).
 */
export function ChainVerifier({ tagHash, chainHead, hashes, assetAddress, className }: { tagHash: string; chainHead: string; hashes: readonly string[]; assetAddress?: string; className?: string }) {
  const t = useTranslations("Trace.verify");
  const [local, setLocal] = useState<string | null>(null);
  const [prefix, setPrefix] = useState<string | null>(null);
  const onChain = api.public.onChain.useQuery({ tagHash }, { retry: false, staleTime: 15_000 });
  const chain = unwrapEnvelope(onChain);

  useEffect(() => {
    let alive = true;
    void replayChain(tagHash, hashes).then((h) => alive && setLocal(h));
    return () => {
      alive = false;
    };
  }, [tagHash, hashes]);

  const anchoredCount = chain.status === "success" && chain.data ? chain.data.eventCount : 0;
  useEffect(() => {
    let alive = true;
    if (anchoredCount > 0) void replayChain(tagHash, hashes.slice(0, anchoredCount)).then((h) => alive && setPrefix(h));
    return () => {
      alive = false;
    };
  }, [tagHash, hashes, anchoredCount]);

  const c1: CheckState = local === null ? "pending" : local === chainHead ? "ok" : "fail";
  const c2: CheckState =
    chain.status === "pending" ? "pending"
    : chain.status === "error" || !chain.data ? "skip"
    : prefix === null ? "pending"
    : prefix === chain.data.head ? "ok" : "fail";

  const allOk = c1 === "ok" && c2 === "ok";
  const rows: { key: string; state: CheckState; label: string; detail?: React.ReactNode }[] = [
    { key: "replay", state: c1, label: t("replay", { count: hashes.length }), detail: local && <HashChip value={local} label="head" /> },
    {
      key: "chain",
      state: c2,
      label: c2 === "skip" ? t(chain.status === "error" && chain.code === "CHAIN_UNAVAILABLE" ? "chainOff" : "notAnchored") : t("onChain", { anchored: anchoredCount, total: hashes.length }),
      detail: assetAddress && (
        <a className="font-mono text-[11px] text-muted-foreground underline-offset-2 hover:underline" target="_blank" rel="noreferrer" href={`https://explorer.solana.com/address/${assetAddress}?cluster=${process.env.NEXT_PUBLIC_SOLANA_CLUSTER ?? "devnet"}`}>
          {assetAddress.slice(0, 6)}…{assetAddress.slice(-4)}
        </a>
      ),
    },
  ];

  return (
    <div className={cn("grid gap-3", className)}>
      <div className="flex items-center gap-2">
        <ShieldCheck className={cn("size-5", allOk ? "text-success" : "text-muted-foreground")} />
        <p className="text-[13px] font-medium">{allOk ? t("verified") : t("title")}</p>
      </div>
      <ul className="grid gap-2">
        {rows.map((r) => (
          <li key={r.key} className="flex items-start gap-2 text-xs">
            <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded-full", r.state === "ok" && "bg-success/15 text-success", r.state === "fail" && "bg-destructive/15 text-destructive", (r.state === "pending" || r.state === "skip") && "bg-muted text-muted-foreground")}>
              {r.state === "ok" ? <Check className="size-3" /> : r.state === "fail" ? <X className="size-3" /> : r.state === "pending" ? <Loader2 className="size-3 animate-spin" /> : <span className="size-1 rounded-full bg-current" />}
            </span>
            <div className="grid gap-1">
              <span>{r.label}</span>
              {r.detail}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
