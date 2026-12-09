import { supabaseAdmin } from "@/lib/supabase/admin";
import { notify } from "@/lib/notifications";
import type { FoundReport, NotificationType, Post } from "@/lib/types";

export async function listPosts(
  opts: { activeOnly?: boolean } = {},
): Promise<Post[]> {
  let query = supabaseAdmin()
    .from("posts")
    .select("*")
    .order("sort_order")
    .order("name");
  if (opts.activeOnly) query = query.eq("is_active", true);
  const { data, error } = await query;
  if (error) console.error("[posts] gagal memuat pos:", error);
  return (data ?? []) as Post[];
}

export async function getPost(id: string | null): Promise<Post | null> {
  if (!id) return null;
  const { data } = await supabaseAdmin()
    .from("posts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return (data as Post | null) ?? null;
}

/** ID semua petugas; bila belum ada petugas, admin yang menerima. */
export async function staffRecipientIds(): Promise<string[]> {
  const db = supabaseAdmin();
  const { data: officers } = await db
    .from("profiles")
    .select("id")
    .eq("role", "officer");
  const ids = ((officers ?? []) as Array<{ id: string }>).map((p) => p.id);
  if (ids.length > 0) return ids;
  const { data: admins } = await db
    .from("profiles")
    .select("id")
    .eq("role", "admin");
  return ((admins ?? []) as Array<{ id: string }>).map((p) => p.id);
}

export async function notifyStaff(
  type: NotificationType,
  title: string,
  body: string,
  link?: string,
  exceptUserId?: string,
): Promise<void> {
  const ids = (await staffRecipientIds()).filter((id) => id !== exceptUserId);
  await Promise.all(ids.map((id) => notify(id, type, title, body, link)));
}

/** Kirim notifikasi ke pihak penemu: petugas bila barang sudah di pos,
 *  selain itu penemu sendiri. */
export async function notifyFinderSide(
  found: Pick<FoundReport, "user_id" | "custody">,
  type: NotificationType,
  title: string,
  body: string,
  link?: string,
): Promise<void> {
  if (found.custody === "POST") {
    await notifyStaff(type, title, body, link);
  } else {
    await notify(found.user_id, type, title, body, link);
  }
}
