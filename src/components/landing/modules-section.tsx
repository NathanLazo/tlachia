import { getTranslations } from "next-intl/server";
import { STAGE_COLOR } from "~/lib/trace/stage-colors";
import { JOURNEY_STAGES } from "~/lib/trace/stages";
import { Reveal } from "./reveal";

export async function ModulesSection() {
  const t = await getTranslations("Landing.modules");
  const ts = await getTranslations("Trace.stages");
  return (
    <section id="modules" className="mx-auto grid max-w-6xl gap-12 px-6 py-28">
      <Reveal className="grid max-w-2xl gap-3">
        <p className="font-mono text-xs text-primary">01 — {t("eyebrow")}</p>
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
        <p className="text-muted-foreground">{t("description")}</p>
      </Reveal>
      <ol className="grid gap-px overflow-hidden rounded-2xl bg-border hairline sm:grid-cols-2 lg:grid-cols-3">
        {JOURNEY_STAGES.map((s, i) => (
          <li key={s} className="group relative bg-background p-6 transition-colors hover:bg-card">
            <Reveal delay={i * 0.06} className="grid gap-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                <span className="size-2 rounded-full transition-transform group-hover:scale-150" style={{ background: STAGE_COLOR[s] }} />
              </div>
              <h3 className="text-lg font-medium tracking-tight">{ts(s)}</h3>
              <p className="text-sm text-muted-foreground">{t(`items.${s}`)}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
