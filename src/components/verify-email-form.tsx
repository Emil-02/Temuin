"use client";

import Link from "next/link";
import { useActionState, useEffect } from "react";
import { toast } from "sonner";
import { MailCheck } from "lucide-react";
import { Button, FieldError, Help, Input, Label } from "@/components/ui";
import {
  resendVerificationAction,
  verifyEmailAction,
} from "@/lib/actions/auth";

export function VerifyEmailForm({ email }: { email: string }) {
  const [state, verify, verifying] = useActionState(verifyEmailAction, null);
  const [resendState, resend, resending] = useActionState(
    resendVerificationAction,
    null,
  );

  useEffect(() => {
    if (state && !state.ok && state.error) toast.error(state.error);
  }, [state]);

  useEffect(() => {
    if (!resendState) return;
    if (resendState.ok) toast.success(resendState.message);
    else if (resendState.error) toast.error(resendState.error);
  }, [resendState]);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl bg-brand-50 p-4 text-sm text-brand-900 ring-1 ring-brand-100">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-brand-600" />
        <p>
          Kode verifikasi dikirim ke{" "}
          <strong className="break-all">{email}</strong>. Bila tidak ada di
          inbox, cek folder <strong>Spam</strong>.
        </p>
      </div>

      <form action={verify} className="space-y-4">
        <input type="hidden" name="email" value={email} />
        <div>
          <Label htmlFor="token">Kode verifikasi</Label>
          <Input
            id="token"
            name="token"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6,10}"
            maxLength={10}
            placeholder="123456"
            className="text-center font-mono text-lg tracking-[0.4em]"
            required
            autoFocus
          />
          <FieldError error={state?.fieldErrors?.token} />
          <Help>
            Kode berlaku terbatas. Jangan bagikan kode ini ke siapa pun.
          </Help>
        </div>
        <Button type="submit" className="w-full" size="lg" loading={verifying}>
          {verifying ? "Memverifikasi…" : "Verifikasi & Masuk"}
        </Button>
      </form>

      <form action={resend} className="text-center text-sm text-slate-500">
        <input type="hidden" name="email" value={email} />
        Tidak menerima kode?{" "}
        <button
          type="submit"
          disabled={resending}
          className="font-semibold text-brand-600 hover:text-brand-700 disabled:opacity-50"
        >
          {resending ? "Mengirim…" : "Kirim ulang"}
        </button>
        <span className="mx-1.5">·</span>
        <Link
          href="/register"
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          Ganti email
        </Link>
      </form>
    </div>
  );
}
