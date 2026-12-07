"use client";

import { ArrowRight, ScanLine } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "~/components/ui/button";
import { Link } from "~/i18n/navigation";

const HeroScene = dynamic(() => import("./hero-scene"), { ssr: false });

function HashTicker() {
  const [hash, setHash] = useState("0000000000000000000000000000000000000000000000000000000000000000");
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => {
      const b = crypto.getRandomValues(new Uint8Array(32));
      setHash(Array.from(b, (x) => x.toString(16).padStart(2, "0")).join(""));
    }, 1600);
    return () => clearInterval(id);
  }, [reduce]);
  return (
    <p aria-hidden className="font-mono text-[11px] text-muted-foreground/70">
      <span className="text-primary">head</span> {hash.slice(0, 24)}…{hash.slice(-8)}
    </p>
  );
}

const noop = () => () => {};
let webglCache: boolean | undefined;
function hasWebgl() {
  if (webglCache === undefined) {
    const c = document.createElement("canvas");
    webglCache = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
  }
  return webglCache;
}

export function Hero() {
  const t = useTranslations("Landing.hero");
  const reduce = useReducedMotion() ?? false;
  const webgl = useSyncExternalStore(noop, hasWebgl, () => false);

  const rise = (delay: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay, duration: 0.7, ease: [0.2, 0.8, 0.2, 1] as const } });

  return (
    <section className="relative isolate flex min-h-[92svh] items-end overflow-hidden pb-16 sm:items-center sm:pb-0">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(80%_60%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent_70%)]" />
      {webgl && (
        <motion.div className="absolute inset-0 -z-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.6 }}>
          <HeroScene reduceMotion={reduce} />
        </motion.div>
      )}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-48 bg-gradient-to-t from-background to-transparent" />

      <div className="mx-auto grid w-full max-w-6xl gap-6 px-6">
        <motion.span {...rise(0.1)} className="w-fit rounded-full bg-background/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur hairline">
          {t("eyebrow")}
        </motion.span>
        <motion.h1 {...rise(0.2)} className="max-w-3xl text-5xl font-semibold tracking-[-0.035em] text-balance sm:text-7xl">
          {t("title")}
        </motion.h1>
        <motion.p {...rise(0.32)} className="max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
          {t("subtitle")}
        </motion.p>
        <motion.div {...rise(0.44)} className="flex flex-wrap items-center gap-3">
          <Button asChild variant="primary" size="lg">
            <Link href="/signup">{t("primary")} <ArrowRight /></Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="bg-background/40 backdrop-blur">
            <Link href="/scan"><ScanLine /> {t("secondary")}</Link>
          </Button>
        </motion.div>
        <motion.div {...rise(0.6)}>
          <HashTicker />
        </motion.div>
      </div>
    </section>
  );
}
