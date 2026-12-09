import type { Metadata } from "next";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { VerifyEmailForm } from "@/components/verify-email-form";

export const metadata: Metadata = { title: "Verifikasi Email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  return (
    <AuthLayout
      title="Cek email Anda"
      subtitle="Masukkan kode verifikasi yang kami kirim untuk mengaktifkan akun."
    >
      {email ? (
        <VerifyEmailForm email={email} />
      ) : (
        <p className="text-sm text-slate-500">
          Alamat email tidak ditemukan.{" "}
          <Link
            href="/register"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            Daftar ulang
          </Link>{" "}
          atau{" "}
          <Link
            href="/login"
            className="font-semibold text-brand-600 hover:text-brand-700"
          >
            masuk
          </Link>
          .
        </p>
      )}
    </AuthLayout>
  );
}
