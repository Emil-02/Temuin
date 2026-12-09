"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Save, UserMinus, UserPlus } from "lucide-react";
import { Button, FieldError, Input } from "@/components/ui";
import { ConfirmActionButton } from "@/components/confirm-dialog";
import {
  addOfficerAction,
  addPostAction,
  revokeOfficerAction,
  updatePostAction,
} from "@/lib/actions/admin";
import type { ActionResult, Post } from "@/lib/types";

function useToastResult(state: ActionResult | null) {
  const router = useRouter();
  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      if (state.message) toast.success(state.message);
      router.refresh();
    } else if (state.error) {
      toast.error(state.error);
    }
  }, [state, router]);
}

/** Submit manual agar isian tidak dikosongkan saat server menolak. Form
 *  juga memasang `action` supaya tetap POST bila dikirim sebelum hidrasi. */
function submitWith(formAction: (payload: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  };
}

export function AddOfficerForm() {
  const [state, formAction, pending] = useActionState(addOfficerAction, null);
  useToastResult(state);
  return (
    <form
      action={formAction}
      onSubmit={submitWith(formAction)}
      className="flex flex-wrap gap-2"
    >
      <div className="min-w-56 flex-1">
        <Input
          name="email"
          type="email"
          placeholder="email petugas (sudah terdaftar)"
          aria-label="Email petugas"
          required
        />
        <FieldError error={state?.fieldErrors?.email} />
      </div>
      <Button type="submit" loading={pending}>
        <UserPlus className="size-4" />
        Jadikan Petugas
      </Button>
    </form>
  );
}

export function RevokeOfficerButton({
  userId,
  name,
}: {
  userId: string;
  name: string;
}) {
  const router = useRouter();
  return (
    <ConfirmActionButton
      title={`Cabut peran petugas ${name}?`}
      description="Akun tetap ada sebagai pengguna biasa, tetapi tidak bisa lagi mengelola barang di pos."
      confirmLabel="Cabut"
      danger
      variant="danger-outline"
      action={async () => {
        const result = await revokeOfficerAction(userId);
        if (result.ok) {
          toast.success(result.message ?? "Dicabut.");
          router.refresh();
        } else {
          toast.error(result.error ?? "Gagal mencabut.");
        }
      }}
    >
      <UserMinus className="size-3.5" />
      Cabut
    </ConfirmActionButton>
  );
}

function PostFields({
  post,
  errors,
}: {
  post?: Pick<Post, "name" | "location_hint" | "is_active">;
  errors?: Record<string, string>;
}) {
  return (
    <>
      <div className="min-w-36 flex-1">
        <Input
          name="name"
          defaultValue={post?.name}
          placeholder="Nama pos, mis. Pos Gerbang Utama"
          aria-label="Nama pos"
          required
        />
        <FieldError error={errors?.name} />
      </div>
      <div className="min-w-48 flex-[2]">
        <Input
          name="location_hint"
          defaultValue={post?.location_hint ?? ""}
          placeholder="Keterangan lokasi (opsional)"
          aria-label="Keterangan lokasi"
        />
        <FieldError error={errors?.location_hint} />
      </div>
      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
        <input
          type="checkbox"
          name="is_active"
          defaultChecked={post?.is_active ?? true}
          className="size-4 accent-brand-600"
        />
        Aktif
      </label>
    </>
  );
}

export function PostEditor({ post }: { post: Post }) {
  const [state, formAction, pending] = useActionState(
    updatePostAction.bind(null, post.id),
    null,
  );
  useToastResult(state);
  return (
    <form
      action={formAction}
      onSubmit={submitWith(formAction)}
      className="flex flex-wrap items-start gap-2 py-3"
    >
      <PostFields post={post} errors={state?.fieldErrors} />
      <Button type="submit" variant="secondary" size="sm" loading={pending}>
        <Save className="size-3.5" />
        Simpan
      </Button>
    </form>
  );
}

export function AddPostForm() {
  const [state, formAction, pending] = useActionState(addPostAction, null);
  const formRef = useRef<HTMLFormElement>(null);
  useToastResult(state);
  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);
  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={submitWith(formAction)}
      className="flex flex-wrap items-start gap-2 pt-3"
    >
      <PostFields errors={state?.fieldErrors} />
      <Button type="submit" size="sm" loading={pending}>
        Tambah Pos
      </Button>
    </form>
  );
}
