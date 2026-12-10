import { allowedEmailDomains, describeEmailDomains } from "./email-domain";

/** Path tujuan setelah login: hanya path internal (cegah open redirect). */
export function safeNext(raw: unknown): string {
  if (typeof raw !== "string") return "/dashboard";
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\"))
    return "/dashboard";
  return raw;
}

/** Login Google aktif bila provider Google sudah dikonfigurasi di Supabase. */
export function googleAuthEnabled(): boolean {
  return process.env.GOOGLE_AUTH_ENABLED === "true";
}

/** Pesan untuk parameter ?error= di halaman login (null bila tidak dikenal). */
export function loginErrorMessage(code: string | undefined): string | null {
  switch (code) {
    case "domain": {
      const domains = allowedEmailDomains();
      return `Akun Google itu bukan email kampus. Masuk dengan akun Google ${
        domains.length > 0 ? describeEmailDomains(domains) : "kampus"
      }.`;
    }
    case "oauth":
      return "Login dengan Google dibatalkan atau gagal. Silakan coba lagi.";
    case "google_disabled":
      return "Login dengan Google belum tersedia. Gunakan email & password.";
    default:
      return null;
  }
}
