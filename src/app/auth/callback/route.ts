import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { allowedEmailDomains, isAllowedEmail } from "@/lib/email-domain";
import { safeNext } from "@/lib/auth-flow";
import { requestOrigin } from "@/lib/request-origin";
import { LEGAL_VERSION } from "@/lib/constants";

/** Akun yang dibuat oleh login Google barusan (bukan akun lama). */
const NEW_ACCOUNT_WINDOW_MS = 5 * 60_000;

/** Tujuan redirect Google OAuth: tukar kode PKCE menjadi sesi login. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const origin = requestOrigin(request.headers);
  const fail = (reason: string) =>
    NextResponse.redirect(`${origin}/login?error=${reason}`);

  const code = params.get("code");
  if (!code) return fail("oauth");

  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) {
    console.error("[auth] exchangeCodeForSession gagal:", error?.message);
    return fail("oauth");
  }
  const user = data.user;

  if (!isAllowedEmail(user.email ?? "", allowedEmailDomains())) {
    await supabase.auth.signOut();
    // Akun non-kampus yang baru saja dibuat lewat Google dihapus agar tidak
    // tersisa; akun lama (mis. pernah daftar dengan password) tidak disentuh.
    const onlyGoogle = (user.identities ?? []).every(
      (i) => i.provider === "google",
    );
    const isNew =
      Date.now() - Date.parse(user.created_at) < NEW_ACCOUNT_WINDOW_MS;
    if (onlyGoogle && isNew) {
      const { error: delError } = await supabaseAdmin().auth.admin.deleteUser(
        user.id,
      );
      if (delError)
        console.error("[auth] hapus akun non-kampus gagal:", delError);
    }
    return fail("domain");
  }

  // Tombol Google menampilkan pernyataan persetujuan; catat seperti
  // pendaftaran dengan email.
  if (!user.user_metadata?.terms_version) {
    const { error: metaError } =
      await supabaseAdmin().auth.admin.updateUserById(user.id, {
        user_metadata: {
          ...user.user_metadata,
          terms_version: LEGAL_VERSION,
          terms_accepted_at: new Date().toISOString(),
        },
      });
    if (metaError) console.error("[auth] simpan persetujuan gagal:", metaError);
  }

  return NextResponse.redirect(`${origin}${safeNext(params.get("next"))}`);
}
