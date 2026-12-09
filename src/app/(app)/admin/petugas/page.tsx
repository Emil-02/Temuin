import type { Metadata } from "next";
import { BadgeCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { Card } from "@/components/ui";
import { AddOfficerForm, RevokeOfficerButton } from "@/components/admin-panels";

export const metadata: Metadata = { title: "Admin · Petugas" };

export default async function AdminOfficersPage() {
  await requireAdmin();
  const db = supabaseAdmin();
  const { data } = await db
    .from("profiles")
    .select("id, full_name")
    .eq("role", "officer")
    .order("full_name");
  const officers = await Promise.all(
    ((data ?? []) as Array<{ id: string; full_name: string }>).map(
      async (p) => {
        const { data: auth } = await db.auth.admin.getUserById(p.id);
        return { ...p, email: auth.user?.email ?? "" };
      },
    ),
  );

  return (
    <Card className="max-w-3xl p-5 sm:p-6">
      <h2 className="mb-1 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-900 uppercase">
        <BadgeCheck className="size-4 text-brand-500" />
        Petugas Pos ({officers.length})
      </h2>
      <p className="mb-4 text-xs text-slate-500">
        Petugas mendaftar dulu dengan email kampus, lalu ditunjuk di sini.
        Petugas bisa mencatat barang temuan, menerima titipan, memutuskan klaim,
        dan mencatat serah terima di pos.
      </p>
      <AddOfficerForm />
      {officers.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
          Belum ada petugas.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-slate-100">
          {officers.map((o) => (
            <li
              key={o.id}
              className="flex items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-800">
                  {o.full_name || "-"}
                </p>
                <p className="truncate text-xs text-slate-400">{o.email}</p>
              </div>
              <RevokeOfficerButton userId={o.id} name={o.full_name} />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
