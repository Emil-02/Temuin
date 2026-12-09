import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";
import { LEGAL_EFFECTIVE_DATE } from "@/lib/constants";

/** Kerangka halaman dokumen legal (Kebijakan Privasi, Syarat Penggunaan). */
export function LegalLayout({
  title,
  intro,
  children,
}: {
  title: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-4">
          <Link href="/">
            <Logo />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-slate-700"
          >
            <ArrowLeft className="size-4" />
            Beranda
          </Link>
        </div>
      </header>

      <article className="mx-auto max-w-3xl px-5 py-10 text-[15px] leading-relaxed text-slate-700">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="mt-2 text-sm text-slate-400">
          Berlaku sejak {LEGAL_EFFECTIVE_DATE}
        </p>
        <div className="mt-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
          {intro}
        </div>
        <div className="mt-8 space-y-8">{children}</div>

        <nav className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t border-slate-200 pt-6 text-sm font-medium">
          <Link href="/privasi" className="text-brand-600 hover:text-brand-700">
            Kebijakan Privasi
          </Link>
          <Link
            href="/ketentuan"
            className="text-brand-600 hover:text-brand-700"
          >
            Syarat Penggunaan
          </Link>
          <Link
            href="/register"
            className="text-brand-600 hover:text-brand-700"
          >
            Daftar
          </Link>
        </nav>
      </article>
    </main>
  );
}

export function LegalSection({
  id,
  title,
  children,
}: {
  id?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="mb-3 font-display text-lg font-bold text-slate-900">
        {title}
      </h2>
      <div className="space-y-3 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </section>
  );
}
