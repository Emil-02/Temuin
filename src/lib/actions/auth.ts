"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  fieldErrorsOf,
  loginSchema,
  registerSchema,
  verifyEmailSchema,
} from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { LEGAL_VERSION } from "@/lib/constants";
import {
  allowedEmailDomains,
  describeEmailDomains,
  isAllowedEmail,
} from "@/lib/email-domain";
import { googleAuthEnabled, safeNext } from "@/lib/auth-flow";
import { requestOrigin } from "@/lib/request-origin";
import type { ActionResult } from "@/lib/types";

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
}

/** Wajib verifikasi email lewat kode OTP (butuh SMTP di Supabase Auth). */
function emailVerificationRequired(): boolean {
  return process.env.REQUIRE_EMAIL_VERIFICATION === "true";
}

function verifyUrl(email: string): string {
  return `/register/verify?email=${encodeURIComponent(email)}`;
}

const EMAIL_TAKEN = {
  ok: false,
  fieldErrors: { email: "Email sudah terdaftar. Silakan login." },
} satisfies ActionResult;

export async function registerAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ip = await clientIp();
  if (!rateLimit(`register:${ip}`, 8, 10 * 60_000)) {
    return {
      ok: false,
      error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
    };
  }

  const parsed = registerSchema.safeParse({
    full_name: formData.get("full_name"),
    email: formData.get("email"),
    password: formData.get("password"),
    accept_terms: formData.get("accept_terms"),
  });
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { full_name, email, password } = parsed.data;

  const domains = allowedEmailDomains();
  if (!isAllowedEmail(email, domains)) {
    return {
      ok: false,
      fieldErrors: {
        email: `Gunakan email kampus (${describeEmailDomains(domains)}).`,
      },
    };
  }

  const metadata = {
    full_name,
    terms_version: LEGAL_VERSION,
    terms_accepted_at: new Date().toISOString(),
  };
  let destination = "/dashboard";

  try {
    if (emailVerificationRequired()) {
      const supabase = await createSupabaseServer();
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: metadata },
      });
      if (error) {
        if (error.code === "user_already_exists") return EMAIL_TAKEN;
        if (error.code === "over_email_send_rate_limit") {
          return {
            ok: false,
            error:
              "Terlalu banyak email verifikasi terkirim. Coba lagi beberapa menit lagi.",
          };
        }
        console.error("[auth] signUp gagal:", error);
        return { ok: false, error: "Registrasi gagal. Coba lagi." };
      }
      // Supabase menyamarkan email yang sudah terverifikasi: user tanpa
      // identity berarti akun dengan email ini sudah ada.
      if (data.user && data.user.identities?.length === 0) return EMAIL_TAKEN;
      if (!data.session) destination = verifyUrl(email);
    } else {
      const admin = supabaseAdmin();
      const { error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: metadata,
      });
      if (createError) {
        const msg = createError.message.toLowerCase();
        if (
          msg.includes("already") ||
          msg.includes("registered") ||
          msg.includes("exists")
        ) {
          return EMAIL_TAKEN;
        }
        console.error("[auth] createUser gagal:", createError);
        return { ok: false, error: "Registrasi gagal. Coba lagi." };
      }

      const supabase = await createSupabaseServer();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) {
        return {
          ok: false,
          error:
            "Akun dibuat, tetapi login otomatis gagal. Silakan login manual.",
        };
      }
    }
  } catch (err) {
    console.error("[auth] register error:", err);
    return {
      ok: false,
      error:
        err instanceof Error && err.message.includes("Konfigurasi")
          ? err.message
          : "Terjadi kesalahan server. Periksa koneksi lalu coba lagi.",
    };
  }

  redirect(destination);
}

export async function verifyEmailAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ip = await clientIp();
  if (!rateLimit(`verify-email:${ip}`, 10, 10 * 60_000)) {
    return {
      ok: false,
      error: "Terlalu banyak percobaan. Coba lagi beberapa menit lagi.",
    };
  }

  const parsed = verifyEmailSchema.safeParse({
    email: formData.get("email"),
    token: formData.get("token"),
  });
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };
  }

  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.verifyOtp({
      email: parsed.data.email,
      token: parsed.data.token,
      type: "email",
    });
    if (error) {
      return {
        ok: false,
        fieldErrors: {
          token: "Kode salah atau sudah kedaluwarsa. Minta kode baru.",
        },
      };
    }
  } catch (err) {
    console.error("[auth] verifyOtp error:", err);
    return { ok: false, error: "Terjadi kesalahan server. Coba lagi." };
  }

  redirect("/dashboard");
}

export async function resendVerificationAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ip = await clientIp();
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!rateLimit(`resend-email:${ip}:${email}`, 3, 10 * 60_000)) {
    return {
      ok: false,
      error: "Terlalu sering meminta kode. Coba lagi beberapa menit lagi.",
    };
  }
  if (!verifyEmailSchema.shape.email.safeParse(email).success) {
    return { ok: false, error: "Email tidak valid." };
  }

  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.resend({ type: "signup", email });
    if (error) {
      if (
        error.code === "over_email_send_rate_limit" ||
        error.code === "over_request_rate_limit"
      ) {
        return {
          ok: false,
          error: "Tunggu sekitar 1 menit sebelum meminta kode baru.",
        };
      }
      console.error("[auth] resend gagal:", error);
      return { ok: false, error: "Gagal mengirim ulang kode. Coba lagi." };
    }
  } catch (err) {
    console.error("[auth] resend error:", err);
    return { ok: false, error: "Terjadi kesalahan server. Coba lagi." };
  }

  return { ok: true, message: "Kode baru sudah dikirim. Cek inbox/spam." };
}

export async function loginAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  const ip = await clientIp();
  if (!rateLimit(`login:${ip}`, 15, 10 * 60_000)) {
    return {
      ok: false,
      error: "Terlalu banyak percobaan login. Coba lagi beberapa menit lagi.",
    };
  }

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };
  }

  let unverifiedEmail: string | null = null;
  try {
    const supabase = await createSupabaseServer();
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    if (error?.code === "email_not_confirmed") {
      unverifiedEmail = parsed.data.email;
    } else if (error) {
      return { ok: false, error: "Email atau password salah." };
    }
  } catch (err) {
    console.error("[auth] login error:", err);
    return { ok: false, error: "Terjadi kesalahan server. Coba lagi." };
  }

  if (unverifiedEmail) redirect(verifyUrl(unverifiedEmail));
  redirect(safeNext(formData.get("next")));
}

/** Mulai login/daftar dengan Google (akun kampus Google Workspace).
 *  Domain email dicek ulang di /auth/callback; parameter `hd` hanya
 *  petunjuk tampilan bagi Google, bukan pembatas. */
export async function googleSignInAction(formData: FormData): Promise<void> {
  if (!googleAuthEnabled()) redirect("/login?error=google_disabled");
  const ip = await clientIp();
  if (!rateLimit(`google:${ip}`, 20, 10 * 60_000))
    redirect("/login?error=oauth");

  const next = safeNext(formData.get("next"));
  const origin = requestOrigin(await headers());
  const domains = allowedEmailDomains();
  let url: string | null = null;
  try {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: "select_account",
          ...(domains.length === 1 ? { hd: domains[0] } : {}),
        },
      },
    });
    if (error) console.error("[auth] signInWithOAuth gagal:", error);
    url = data?.url ?? null;
  } catch (err) {
    console.error("[auth] google sign-in error:", err);
  }
  redirect(url ?? "/login?error=oauth");
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await createSupabaseServer();
    await supabase.auth.signOut();
  } catch (err) {
    console.error("[auth] logout error:", err);
  }
  redirect("/");
}
