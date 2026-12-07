import { setRequestLocale } from "next-intl/server";
import { Logo } from "~/components/brand/logo";
import { QrScanner } from "~/components/trace/qr-scanner";
import { Link } from "~/i18n/navigation";

/** Public: consumers scan a package QR without an account. */
export default async function ScanPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <div className="flex min-h-svh flex-col p-6">
      <Link href="/" className="w-fit"><Logo /></Link>
      <main className="grid flex-1 place-items-center py-10">
        <QrScanner />
      </main>
    </div>
  );
}
