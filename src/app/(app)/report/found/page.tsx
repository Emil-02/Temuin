import type { Metadata } from "next";
import { after, connection } from "next/server";
import { HandHeart } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { ReportForm } from "@/components/report-form";
import { warmupAi } from "@/lib/ai";
import { createFoundReportAction } from "@/lib/actions/reports";
import { getProfile, requireUser } from "@/lib/auth";
import { isStaff } from "@/lib/custody";
import { listPosts } from "@/lib/posts";

export const metadata: Metadata = { title: "Laporkan Barang Ditemukan" };

export default async function ReportFoundPage() {
  // Muat model AI di server kampus selagi user menyiapkan foto (hindari cold
  // start). Hanya saat request nyata, bukan saat build/prerender.
  await connection();
  after(() => warmupAi());

  const user = await requireUser();
  const [profile, posts] = await Promise.all([
    getProfile(user.id),
    listPosts({ activeOnly: true }),
  ]);
  const staff = isStaff(profile?.role);

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <PageHeader
        title={
          staff ? "Catat Barang Temuan di Pos" : "Laporkan Barang Ditemukan"
        }
        description={
          staff
            ? "Barang yang Anda catat langsung tersimpan di pos dan siap dicocokkan dengan laporan kehilangan."
            : "Terima kasih sudah peduli. Data sensitif barang hanya dipakai untuk verifikasi pemilik — tidak dipublikasikan."
        }
        action={
          <span className="hidden rounded-2xl bg-amber-50 p-3 text-amber-600 sm:block">
            <HandHeart className="size-6" />
          </span>
        }
      />
      <ReportForm
        type="FOUND"
        action={createFoundReportAction}
        posts={posts.map(({ id, name, location_hint }) => ({
          id,
          name,
          location_hint,
        }))}
        staff={staff}
      />
    </div>
  );
}
