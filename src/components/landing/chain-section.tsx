import { getTranslations } from "next-intl/server";
import { Reveal } from "./reveal";

const STEPS = ["record", "hash", "anchor"] as const;

export async function ChainSection() {
  const t = await getTranslations("Landing.chain");
  return (
    <section id="chain" className="relative border-y bg-card/40">
      <div className="mx-auto grid max-w-6xl gap-12 px-6 py-28 lg:grid-cols-[1fr_1.1fr] lg:items-center">
        <Reveal className="grid gap-3">
          <p className="font-mono text-xs text-primary">02 — {t("eyebrow")}</p>
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">{t("title")}</h2>
          <p className="text-muted-foreground">{t("description")}</p>
          <ol className="mt-6 grid gap-5">
            {STEPS.map((s, i) => (
              <li key={s} className="grid grid-cols-[28px_1fr] gap-3">
                <span className="grid size-7 place-items-center rounded-full bg-primary/12 font-mono text-xs text-primary">{i + 1}</span>
                <div className="grid gap-1">
                  <h3 className="font-medium">{t(`steps.${s}.title`)}</h3>
                  <p className="text-sm text-muted-foreground">{t(`steps.${s}.body`)}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={0.1}>
          <pre className="overflow-x-auto rounded-2xl bg-background p-6 font-mono text-[12px] leading-6 text-muted-foreground hairline">
{`genesis = sha256("tlachia/genesis" ‖ sha256(earTag))

for event in events:
    h    = sha256(canonical(event))
    head = sha256(head ‖ h)          `}<span className="text-primary">{`# off-chain · postgres`}</span>{`

program.append_event(index, h)      `}<span className="text-primary">{`# on-chain · solana`}</span>{`
  require!(index == asset.event_count)
  asset.head = sha256(asset.head ‖ h)

verify: replay(head) == asset.head  `}<span className="text-success">{`✓`}</span>
          </pre>
        </Reveal>
      </div>
    </section>
  );
}
