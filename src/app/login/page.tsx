import type { Metadata } from "next";
import { AlertCircle } from "lucide-react";
import { AuthLayout } from "@/components/auth-layout";
import { AuthForm } from "@/components/auth-form";
import { GoogleSignIn } from "@/components/google-sign-in";
import { loginAction } from "@/lib/actions/auth";
import { googleAuthEnabled, loginErrorMessage } from "@/lib/auth-flow";
import { allowedEmailDomains, describeEmailDomains } from "@/lib/email-domain";

export const metadata: Metadata = { title: "Masuk" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const notice = loginErrorMessage(error);
  const domains = allowedEmailDomains();
  return (
    <AuthLayout
      title="Selamat datang kembali"
      subtitle="Masuk untuk melanjutkan pencarian barang Anda."
    >
      {notice && (
        <p
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-3 text-sm text-rose-700 ring-1 ring-rose-200"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          {notice}
        </p>
      )}
      {googleAuthEnabled() && (
        <GoogleSignIn
          mode="login"
          next={next}
          campusLabel={
            domains.length > 0 ? describeEmailDomains(domains) : undefined
          }
        />
      )}
      <AuthForm mode="login" action={loginAction} next={next} />
    </AuthLayout>
  );
}
