import type { Metadata } from "next";
import { Warehouse } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { listPosts } from "@/lib/posts";
import { Card } from "@/components/ui";
import { AddPostForm, PostEditor } from "@/components/admin-panels";

export const metadata: Metadata = { title: "Admin · Pos" };

export default async function AdminPostsPage() {
  await requireAdmin();
  const posts = await listPosts();

  return (
    <Card className="max-w-3xl p-5 sm:p-6">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-900 uppercase">
        <Warehouse className="size-4 text-amber-500" />
        Pos Penyimpanan ({posts.length})
      </h2>
      <p className="mb-1 text-xs text-slate-500">
        Nama &amp; keterangan tampil ke mahasiswa saat menitipkan atau mengambil
        barang. Pos nonaktif tidak bisa dipilih untuk titipan baru.
      </p>
      <div className="divide-y divide-slate-100">
        {posts.map((p) => (
          <PostEditor key={p.id} post={p} />
        ))}
      </div>
      <div className="mt-2 border-t border-slate-100 pt-2">
        <p className="mt-2 text-xs font-semibold text-slate-500">
          Tambah pos baru
        </p>
        <AddPostForm />
      </div>
    </Card>
  );
}
