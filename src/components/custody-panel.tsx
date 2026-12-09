"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { PackageCheck, Undo2, Warehouse } from "lucide-react";
import { Label, Select } from "@/components/ui";
import { ConfirmActionButton } from "@/components/confirm-dialog";
import {
  cancelDepositAction,
  depositToPostAction,
  receiveAtPostAction,
} from "@/lib/actions/custody";
import type { ActionResult, Post } from "@/lib/types";

function useRunAction() {
  const router = useRouter();
  return async (run: () => Promise<ActionResult>) => {
    const result = await run();
    if (result.ok) {
      toast.success(result.message ?? "Tersimpan.");
      router.refresh();
    } else {
      toast.error(result.error ?? "Gagal menyimpan.");
    }
  };
}

/** Penemu memilih pos lalu menitipkan barang. */
export function DepositToPostForm({
  reportId,
  posts,
}: {
  reportId: string;
  posts: Pick<Post, "id" | "name" | "location_hint">[];
}) {
  const runAction = useRunAction();
  const [postId, setPostId] = useState(posts[0]?.id ?? "");
  const post = posts.find((p) => p.id === postId);
  if (posts.length === 0) return null;

  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="deposit_post">Pos tujuan</Label>
        <Select
          id="deposit_post"
          value={postId}
          onChange={(e) => setPostId(e.target.value)}
        >
          {posts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
              {p.location_hint ? ` — ${p.location_hint}` : ""}
            </option>
          ))}
        </Select>
      </div>
      <ConfirmActionButton
        title={`Titipkan ke ${post?.name ?? "pos"}?`}
        description="Antar barang ke pos tersebut. Setelah petugas menerima barang, klaim dan serah terima diurus petugas — Anda tidak perlu bertemu pemilik."
        confirmLabel="Ya, titipkan"
        variant="secondary"
        size="md"
        className="w-full"
        action={() => runAction(() => depositToPostAction(reportId, postId))}
      >
        <Warehouse className="size-4" />
        Titipkan ke Pos
      </ConfirmActionButton>
    </div>
  );
}

export function CancelDepositButton({ reportId }: { reportId: string }) {
  const runAction = useRunAction();
  return (
    <ConfirmActionButton
      title="Batalkan penitipan?"
      description="Barang kembali tercatat dipegang Anda sendiri."
      confirmLabel="Batalkan"
      variant="secondary"
      size="sm"
      className="w-full"
      action={() => runAction(() => cancelDepositAction(reportId))}
    >
      <Undo2 className="size-3.5" />
      Batalkan penitipan
    </ConfirmActionButton>
  );
}

export function ReceiveAtPostButton({
  reportId,
  postName,
  className,
}: {
  reportId: string;
  postName: string;
  className?: string;
}) {
  const runAction = useRunAction();
  return (
    <ConfirmActionButton
      title="Barang sudah diterima di pos?"
      description={`Pastikan barang fisik sudah ada di ${postName} dan sesuai foto/deskripsi laporan.`}
      confirmLabel="Ya, sudah diterima"
      variant="primary"
      size="sm"
      className={className}
      action={() => runAction(() => receiveAtPostAction(reportId))}
    >
      <PackageCheck className="size-3.5" />
      Terima Barang
    </ConfirmActionButton>
  );
}
