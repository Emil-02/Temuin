import type { Metadata } from "next";
import { connection } from "next/server";
import { AuthLayout } from "@/components/auth-layout";
import { AuthForm } from "@/components/auth-form";
import { registerAction } from "@/lib/actions/auth";
import { allowedEmailDomains, describeEmailDomains } from "@/lib/email-domain";

export const metadata: Metadata = { title: "Daftar" };

export default async function RegisterPage() {
  // ALLOWED_EMAIL_DOMAINS dibaca saat request, bukan saat build.
  await connection();
  const domains = allowedEmailDomains();
  return (
    <AuthLayout
      title="Buat akun Temuin"
      subtitle="Gratis — laporkan barang hilang atau bantu kembalikan barang temuan."
    >
      <AuthForm
        mode="register"
        action={registerAction}
        emailDomains={
          domains.length > 0 ? describeEmailDomains(domains) : undefined
        }
        emailPlaceholder={
          domains.length > 0 ? `nama@${domains[domains.length - 1]}` : undefined
        }
      />
    </AuthLayout>
  );
}
