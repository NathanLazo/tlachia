import { setRequestLocale } from "next-intl/server";
import { SignUpForm } from "../_components/signup-form";

export default async function SignUpPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return <SignUpForm />;
}
