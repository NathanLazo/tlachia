"use client";

import { Camera, ScanLine } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "~/i18n/navigation";
import { Button } from "../ui/button";
import { Input } from "../ui/input";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
declare global {
  interface Window {
    BarcodeDetector?: new (opts: { formats: string[] }) => Detector;
  }
}

/** Extracts a trace code from a scanned URL (…/trace/CODE) or a bare code. */
export function codeFromScan(raw: string): string {
  const m = raw.match(/\/trace\/([^/?#]+)/);
  return decodeURIComponent(m?.[1] ?? raw).trim();
}

/** Native BarcodeDetector (no library); manual entry fallback. */
export function QrScanner() {
  const t = useTranslations("Scan");
  const router = useRouter();
  const video = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);
  const [supported, setSupported] = useState(true);
  const [manual, setManual] = useState("");

  useEffect(() => setSupported(typeof window !== "undefined" && !!window.BarcodeDetector), []);

  useEffect(() => {
    if (!active || !window.BarcodeDetector) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
    void navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }).then(async (s) => {
      stream = s;
      if (!video.current || stopped) return;
      video.current.srcObject = s;
      await video.current.play();
      const tick = async () => {
        if (stopped || !video.current) return;
        const [hit] = await detector.detect(video.current).catch(() => []);
        if (hit) {
          stopped = true;
          router.push(`/trace/${encodeURIComponent(codeFromScan(hit.rawValue))}`);
          return;
        }
        raf = requestAnimationFrame(() => void tick());
      };
      void tick();
    }).catch(() => setActive(false));
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, [active, router]);

  return (
    <div className="grid w-full max-w-sm gap-5 text-center">
      <h1 className="text-xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-[13px] text-muted-foreground">{t("description")}</p>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-black/90 hairline">
        <video ref={video} muted playsInline className="size-full object-cover" />
        <div className="pointer-events-none absolute inset-8 rounded-xl shadow-[0_0_0_1px_var(--primary),0_0_0_9999px_rgb(0_0_0/0.35)]" />
        {active && <ScanLine className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto size-10 -translate-y-1/2 animate-pulse text-primary" />}
        {!active && (
          <div className="absolute inset-0 grid place-items-center">
            <Button variant="primary" onClick={() => setActive(true)} disabled={!supported}>
              <Camera /> {supported ? t("start") : t("unsupported")}
            </Button>
          </div>
        )}
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (manual.trim()) router.push(`/trace/${encodeURIComponent(codeFromScan(manual))}`); }}>
        <Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder={t("manual")} aria-label={t("manual")} className="font-mono" />
        <Button type="submit">{t("go")}</Button>
      </form>
    </div>
  );
}
