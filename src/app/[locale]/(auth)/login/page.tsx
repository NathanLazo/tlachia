import { setRequestLocale } from "next-intl/server";
import { LoginForm } from "../_components/login-form";

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <LoginForm />;
}
