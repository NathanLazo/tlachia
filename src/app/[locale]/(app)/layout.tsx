import { cookies } from "next/headers";
import { setRequestLocale } from "next-intl/server";
import { AppShell } from "~/components/shell/app-shell";
import { redirect } from "~/i18n/navigation";
import { auth } from "~/server/auth";
import { resolveViewer } from "~/server/auth/viewer";
import { db } from "~/server/db";

/** Auth gate for the panel. Procedures re-check on every call; this is UX. */
export default async function AppLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await auth();
  if (!session?.user?.id) return redirect({ href: "/login", locale });
  const viewer = await resolveViewer(db, session.user.id);
  if (!viewer) return redirect({ href: "/login", locale });
  const open = (await cookies()).get("sidebar_state")?.value !== "false";

  return (
    <AppShell
      defaultOpen={open}
      viewer={{ name: viewer.name, email: session.user.email ?? "", organizationName: viewer.organizationName, role: viewer.role }}
    >
      {children}
    </AppShell>
  );
}
