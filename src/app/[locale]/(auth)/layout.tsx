import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { Logo } from "~/components/brand/logo";
import { Link } from "~/i18n/navigation";

export default async function AuthLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("Auth");
  return (
    <div className="grid min-h-svh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col p-6 sm:p-10">
        <Link href="/" className="w-fit"><Logo /></Link>
        <main className="mx-auto grid w-full max-w-sm flex-1 content-center py-10">{children}</main>
      </div>
      <aside className="grain relative hidden overflow-hidden bg-[radial-gradient(120%_80%_at_80%_10%,color-mix(in_oklch,var(--primary)_28%,transparent),transparent_60%),radial-gradient(90%_70%_at_10%_90%,color-mix(in_oklch,var(--stage-breeding)_22%,transparent),transparent_60%)] p-10 lg:flex lg:flex-col lg:justify-end">
        <svg aria-hidden viewBox="0 0 400 400" className="absolute inset-0 m-auto size-[70%] opacity-50">
          {Array.from({ length: 18 }, (_, i) => (
            <ellipse key={i} cx="200" cy="200" rx={40 + i * 9} ry={22 + i * 7} fill="none" stroke="currentColor" strokeOpacity={0.08 + (i % 3) * 0.04} transform={`rotate(${i * 4} 200 200)`} />
          ))}
        </svg>
        <blockquote className="relative max-w-md text-2xl font-medium tracking-tight text-balance">{t("quote")}</blockquote>
        <p className="relative mt-3 font-mono text-xs text-muted-foreground">sha256 · solana · postgres</p>
      </aside>
    </div>
  );
}
