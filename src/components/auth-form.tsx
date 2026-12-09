"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button, FieldError, Help, Input, Label } from "@/components/ui";
import type { ActionResult } from "@/lib/types";

type AuthAction = (
  prev: ActionResult | null,
  formData: FormData,
) => Promise<ActionResult>;

export function AuthForm({
  mode,
  action,
  next,
  emailDomains,
  emailPlaceholder,
}: {
  mode: "login" | "register";
  action: AuthAction;
  next?: string;
  /** Mis. "@unismuh.ac.id / @student.unismuh.ac.id" bila pendaftaran dibatasi. */
  emailDomains?: string;
  emailPlaceholder?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);

  useEffect(() => {
    if (state && !state.ok && state.error) toast.error(state.error);
  }, [state]);

  // Submit manual: `<form action>` di React 19 mengosongkan semua kolom
  // setelah action selesai, sehingga pengguna harus mengetik ulang saat
  // server menolak (mis. email bukan domain kampus). `action` tetap dipasang
  // agar form yang dikirim sebelum JavaScript siap tetap POST ke server
  // action (bukan GET yang membawa password di URL); onSubmit yang
  // memanggil preventDefault membuat React melewati action bawaan itu.
  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form action={formAction} onSubmit={onSubmit} className="space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "register" && (
        <div>
          <Label htmlFor="full_name">Nama Lengkap</Label>
          <Input
            id="full_name"
            name="full_name"
            placeholder="Nama Anda"
            autoComplete="name"
            required
          />
          <FieldError error={state?.fieldErrors?.full_name} />
        </div>
      )}
      <div>
        <Label htmlFor="email">
          {mode === "register" && emailDomains ? "Email kampus" : "Email"}
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder={
            mode === "register" && emailPlaceholder
              ? emailPlaceholder
              : "nama@email.com"
          }
          autoComplete="email"
          required
        />
        {mode === "register" && emailDomains && (
          <Help>Hanya bisa memakai email {emailDomains}.</Help>
        )}
        <FieldError error={state?.fieldErrors?.email} />
      </div>
      <div>
        <div className="flex items-center justify-between">
          <Label htmlFor="password">Password</Label>
        </div>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder={
            mode === "register" ? "Minimal 8 karakter" : "Password Anda"
          }
          autoComplete={
            mode === "register" ? "new-password" : "current-password"
          }
          required
        />
        <FieldError error={state?.fieldErrors?.password} />
      </div>

      {mode === "register" && (
        <div>
          <label className="flex items-start gap-2.5 text-sm text-slate-600">
            <input
              type="checkbox"
              name="accept_terms"
              required
              className="mt-0.5 size-4 shrink-0 rounded border-slate-300 accent-brand-600"
            />
            <span>
              Saya menyetujui{" "}
              <Link
                href="/ketentuan"
                target="_blank"
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                Syarat Penggunaan
              </Link>{" "}
              dan{" "}
              <Link
                href="/privasi"
                target="_blank"
                className="font-semibold text-brand-600 hover:text-brand-700"
              >
                Kebijakan Privasi
              </Link>
              , termasuk pemrosesan data laporan oleh AI.
            </span>
          </label>
          <FieldError error={state?.fieldErrors?.accept_terms} />
        </div>
      )}

      <Button type="submit" className="w-full" size="lg" loading={pending}>
        {pending
          ? mode === "register"
            ? "Membuat akun…"
            : "Masuk…"
          : mode === "register"
            ? "Buat Akun"
            : "Masuk"}
      </Button>

      <p className="pt-1 text-center text-sm text-slate-500">
        {mode === "register" ? (
          <>
            Sudah punya akun?{" "}
            <Link
              href="/login"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Masuk
            </Link>
          </>
        ) : (
          <>
            Belum punya akun?{" "}
            <Link
              href="/register"
              className="font-semibold text-brand-600 hover:text-brand-700"
            >
              Daftar gratis
            </Link>
          </>
        )}
      </p>
    </form>
  );
}
