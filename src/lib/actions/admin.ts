"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notify } from "@/lib/notifications";
import { fieldErrorsOf } from "@/lib/validation";
import type { ActionResult, UserRole } from "@/lib/types";

const MAX_USER_PAGES = 20;

/** Cari akun berdasarkan email (Supabase Auth tidak punya filter email). */
async function findUserIdByEmail(email: string): Promise<string | null> {
  const admin = supabaseAdmin().auth.admin;
  for (let page = 1; page <= MAX_USER_PAGES; page++) {
    const { data, error } = await admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found.id;
    if (data.users.length < 1000) return null;
  }
  return null;
}

function refreshAdmin() {
  revalidatePath("/admin", "layout");
  revalidatePath("/petugas");
}

export async function addOfficerAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .safeParse(formData.get("email"));
  if (!parsed.success) {
    return { ok: false, fieldErrors: { email: "Format email tidak valid" } };
  }
  const email = parsed.data;

  let userId: string | null;
  try {
    userId = await findUserIdByEmail(email);
  } catch (err) {
    console.error("[admin] cari user gagal:", err);
    return { ok: false, error: "Gagal mencari akun. Coba lagi." };
  }
  if (!userId) {
    return {
      ok: false,
      fieldErrors: {
        email: "Akun belum terdaftar. Minta petugas mendaftar dulu.",
      },
    };
  }

  const db = supabaseAdmin();
  const { data: profile } = await db
    .from("profiles")
    .select("role, full_name")
    .eq("id", userId)
    .maybeSingle();
  const role = (profile?.role ?? "user") as UserRole;
  if (role === "admin") {
    return { ok: false, fieldErrors: { email: "Akun ini adalah admin." } };
  }
  if (role === "officer") {
    return { ok: true, message: `${profile?.full_name} sudah petugas.` };
  }

  const { error } = await db
    .from("profiles")
    .update({ role: "officer" })
    .eq("id", userId)
    .eq("role", "user");
  if (error) {
    console.error("[admin] set officer gagal:", error);
    return { ok: false, error: "Gagal menyimpan peran." };
  }
  await notify(
    userId,
    "SYSTEM",
    "Anda ditunjuk sebagai Petugas Pos",
    "Menu Pos Satpam kini tersedia untuk mencatat barang temuan, memutuskan klaim, dan serah terima.",
    "/petugas",
  );
  refreshAdmin();
  return {
    ok: true,
    message: `${profile?.full_name || email} kini petugas pos.`,
  };
}

export async function revokeOfficerAction(
  userId: string,
): Promise<ActionResult> {
  await requireAdmin();
  const { data } = await supabaseAdmin()
    .from("profiles")
    .update({ role: "user" })
    .eq("id", userId)
    .eq("role", "officer")
    .select("id")
    .maybeSingle();
  if (!data) return { ok: false, error: "Akun ini bukan petugas." };
  refreshAdmin();
  return { ok: true, message: "Peran petugas dicabut." };
}

const postSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Nama pos minimal 2 karakter")
    .max(80, "Nama pos terlalu panjang"),
  location_hint: z
    .string()
    .trim()
    .max(160, "Keterangan terlalu panjang")
    .transform((v) => (v === "" ? null : v)),
  is_active: z.boolean(),
});

function postInput(formData: FormData) {
  return postSchema.safeParse({
    name: formData.get("name") ?? "",
    location_hint: formData.get("location_hint") ?? "",
    is_active: formData.get("is_active") === "on",
  });
}

export async function updatePostAction(
  postId: string,
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = postInput(formData);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const { data, error } = await supabaseAdmin()
    .from("posts")
    .update(parsed.data)
    .eq("id", postId)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("[admin] update pos gagal:", error);
    return { ok: false, error: "Gagal menyimpan pos." };
  }
  refreshAdmin();
  return { ok: true, message: "Pos disimpan." };
}

export async function addPostAction(
  _prev: ActionResult | null,
  formData: FormData,
): Promise<ActionResult> {
  await requireAdmin();
  const parsed = postInput(formData);
  if (!parsed.success) {
    return { ok: false, fieldErrors: fieldErrorsOf(parsed.error) };
  }
  const db = supabaseAdmin();
  const { count } = await db
    .from("posts")
    .select("id", { count: "exact", head: true });
  const { error } = await db
    .from("posts")
    .insert({ ...parsed.data, sort_order: (count ?? 0) + 1 });
  if (error) {
    console.error("[admin] tambah pos gagal:", error);
    return { ok: false, error: "Gagal menambah pos." };
  }
  refreshAdmin();
  return { ok: true, message: "Pos ditambahkan." };
}
