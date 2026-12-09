"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getProfile, requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/custody";
import { getPost, notifyStaff } from "@/lib/posts";
import { addStatusHistory, getFoundReport } from "@/lib/reports";
import { notify } from "@/lib/notifications";
import { rateLimit } from "@/lib/rate-limit";
import type { ActionResult } from "@/lib/types";

const DONE_STATUSES = ["RETURNED", "CLOSED"];

function refresh(reportId: string) {
  revalidatePath(`/reports/${reportId}`);
  revalidatePath("/reports");
  revalidatePath("/petugas");
}

/** Penemu menitipkan barang ke pos → menunggu diterima petugas. */
export async function depositToPostAction(
  reportId: string,
  postId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!rateLimit(`custody:${user.id}`, 20, 10 * 60_000)) {
    return { ok: false, error: "Terlalu sering. Coba lagi sebentar." };
  }
  const report = await getFoundReport(reportId);
  if (!report || report.user_id !== user.id) {
    return { ok: false, error: "Laporan tidak ditemukan." };
  }
  if (DONE_STATUSES.includes(report.status)) {
    return { ok: false, error: "Laporan sudah selesai." };
  }
  if (report.custody !== "FINDER") {
    return { ok: false, error: "Barang sudah dititipkan ke pos." };
  }
  const post = await getPost(postId);
  if (!post || !post.is_active) {
    return { ok: false, error: "Pilih pos penyimpanan yang tersedia." };
  }

  const db = supabaseAdmin();
  // Klaim yang sudah disetujui sedang diatur lewat chat dengan penemu;
  // jangan pindahkan barang di tengah serah terima.
  const { data: matchRows } = await db
    .from("matches")
    .select("id")
    .eq("found_report_id", reportId);
  const matchIds = ((matchRows ?? []) as Array<{ id: string }>).map(
    (m) => m.id,
  );
  if (matchIds.length > 0) {
    const { count } = await db
      .from("claims")
      .select("id", { count: "exact", head: true })
      .in("match_id", matchIds)
      .in("status", ["APPROVED", "HANDOVER"]);
    if ((count ?? 0) > 0) {
      return {
        ok: false,
        error:
          "Ada klaim yang sudah disetujui. Selesaikan serah terima dengan pemilik lewat chat.",
      };
    }
  }

  const { data: updated } = await db
    .from("found_reports")
    .update({ custody: "PENDING_POST", post_id: post.id })
    .eq("id", reportId)
    .eq("custody", "FINDER") // guard anti race
    .select("id")
    .maybeSingle();
  if (!updated) {
    return { ok: false, error: "Status barang berubah. Muat ulang halaman." };
  }

  await Promise.all([
    addStatusHistory(
      "FOUND",
      reportId,
      report.status,
      `Akan dititipkan ke ${post.name}`,
    ),
    notifyStaff(
      "SYSTEM",
      "Barang akan dititipkan ke pos",
      `"${report.item_name}" akan diantar ke ${post.name}. Terima barangnya di menu Pos Satpam.`,
      "/petugas",
    ),
  ]);
  refresh(reportId);
  return {
    ok: true,
    message: `Antar barang ke ${post.name}. Petugas akan menandai barang sudah diterima.`,
  };
}

/** Penemu membatalkan penitipan selama barang belum diterima petugas. */
export async function cancelDepositAction(
  reportId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const report = await getFoundReport(reportId);
  if (!report || report.user_id !== user.id) {
    return { ok: false, error: "Laporan tidak ditemukan." };
  }
  const { data: updated } = await supabaseAdmin()
    .from("found_reports")
    .update({ custody: "FINDER", post_id: null })
    .eq("id", reportId)
    .eq("custody", "PENDING_POST") // guard: belum diterima petugas
    .select("id")
    .maybeSingle();
  if (!updated) {
    return {
      ok: false,
      error: "Barang sudah diterima petugas dan tidak bisa dibatalkan.",
    };
  }
  await addStatusHistory(
    "FOUND",
    reportId,
    report.status,
    "Penitipan ke pos dibatalkan",
  );
  refresh(reportId);
  return { ok: true, message: "Penitipan dibatalkan." };
}

/** Petugas menandai barang titipan sudah diterima secara fisik di pos. */
export async function receiveAtPostAction(
  reportId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!isStaff((await getProfile(user.id))?.role)) {
    return { ok: false, error: "Hanya petugas yang dapat menerima barang." };
  }
  const report = await getFoundReport(reportId);
  if (!report) return { ok: false, error: "Laporan tidak ditemukan." };
  if (DONE_STATUSES.includes(report.status)) {
    return { ok: false, error: "Laporan sudah selesai." };
  }

  const { data: updated } = await supabaseAdmin()
    .from("found_reports")
    .update({
      custody: "POST",
      custody_received_by: user.id,
      custody_received_at: new Date().toISOString(),
    })
    .eq("id", reportId)
    .eq("custody", "PENDING_POST") // guard anti race
    .select("id")
    .maybeSingle();
  if (!updated) {
    return {
      ok: false,
      error: "Barang sudah diterima atau penitipan dibatalkan. Muat ulang.",
    };
  }

  const post = await getPost(report.post_id);
  const where = post?.name ?? "pos";
  await Promise.all([
    addStatusHistory(
      "FOUND",
      reportId,
      report.status,
      `Diterima petugas — disimpan di ${where}`,
    ),
    notify(
      report.user_id,
      "SYSTEM",
      "Barang titipan sudah diterima",
      `"${report.item_name}" sudah diterima petugas di ${where}. Klaim dan serah terima kini diurus petugas. Terima kasih!`,
      `/reports/${reportId}?t=found`,
    ),
  ]);
  refresh(reportId);
  return { ok: true, message: `Barang diterima di ${where}.` };
}
