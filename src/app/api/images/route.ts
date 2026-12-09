import { NextResponse, type NextRequest } from "next/server";
import { getProfile, getSessionUser } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { getFoundReport, getLostReport } from "@/lib/reports";
import { STORAGE_BUCKET } from "@/lib/constants";
import { isStaff, staffCanView } from "@/lib/custody";
import type { FoundReport } from "@/lib/types";

/**
 * Serve foto laporan dari bucket PRIVAT via signed URL.
 * Diizinkan untuk: pemilik laporan, pemilik laporan lawan pada match
 * yang melibatkan laporan ini, petugas (barang di pos), dan admin.
 */
export async function GET(request: NextRequest) {
  const user = await getSessionUser();
  if (!user) return new NextResponse("Unauthorized", { status: 401 });

  const type = request.nextUrl.searchParams.get("type");
  const id = request.nextUrl.searchParams.get("id");
  if ((type !== "lost" && type !== "found") || !id) {
    return new NextResponse("Bad request", { status: 400 });
  }

  const report =
    type === "lost" ? await getLostReport(id) : await getFoundReport(id);
  if (!report?.image_url) return new NextResponse("Not found", { status: 404 });

  let authorized = report.user_id === user.id;

  if (!authorized) {
    const db = supabaseAdmin();
    const col = type === "lost" ? "lost_report_id" : "found_report_id";
    const { data: matches } = await db
      .from("matches")
      .select("lost_report_id, found_report_id")
      .eq(col, id);
    const counterpartIds = (
      (matches ?? []) as Array<{
        lost_report_id: string;
        found_report_id: string;
      }>
    ).map((m) => (type === "lost" ? m.found_report_id : m.lost_report_id));

    if (counterpartIds.length > 0) {
      const otherTable = type === "lost" ? "found_reports" : "lost_reports";
      const { count } = await db
        .from(otherTable)
        .select("id", { count: "exact", head: true })
        .in("id", counterpartIds)
        .eq("user_id", user.id);
      authorized = (count ?? 0) > 0;
    }
  }

  if (!authorized) {
    const role = (await getProfile(user.id))?.role;
    if (role === "admin") {
      authorized = true;
    } else if (isStaff(role)) {
      // Petugas: foto barang titipan/di pos, serta foto laporan kehilangan
      // yang cocok dengan barang di pos (untuk menilai klaim).
      if (type === "found") {
        authorized = staffCanView(report as FoundReport, role);
      } else {
        const db = supabaseAdmin();
        const { data: matches } = await db
          .from("matches")
          .select("found_report_id")
          .eq("lost_report_id", id);
        const foundIds = (
          (matches ?? []) as Array<{ found_report_id: string }>
        ).map((m) => m.found_report_id);
        if (foundIds.length > 0) {
          const { count } = await db
            .from("found_reports")
            .select("id", { count: "exact", head: true })
            .in("id", foundIds)
            .eq("custody", "POST");
          authorized = (count ?? 0) > 0;
        }
      }
    }
  }

  if (!authorized) return new NextResponse("Forbidden", { status: 403 });

  const { data } = await supabaseAdmin()
    .storage.from(STORAGE_BUCKET)
    .createSignedUrl(report.image_url, 300);
  if (!data?.signedUrl) return new NextResponse("Not found", { status: 404 });

  return NextResponse.redirect(data.signedUrl);
}
