import type { Metadata } from "next";
import Link from "next/link";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileSearch,
  Percent,
  Users,
} from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getAdminStats } from "@/lib/admin-stats";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui";
import { BarRow, DailyBars } from "@/components/stat-bars";

export const metadata: Metadata = { title: "Admin" };

function formatDuration(hours: number | null): string {
  if (hours === null) return "-";
  if (hours < 1) return "< 1 jam";
  if (hours < 48) return `${Math.round(hours)} jam`;
  return `${(hours / 24).toFixed(1).replace(".", ",")} hari`;
}

export default async function AdminDashboardPage() {
  await requireAdmin();
  const s = await getAdminStats();
  const n = (v: number) => v.toLocaleString("id-ID");

  const cards = [
    {
      label: "Barang kembali",
      value: n(s.returned),
      icon: CheckCircle2,
      tone: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Tingkat pengembalian",
      value: `${s.recoveryRate.toFixed(0)}%`,
      icon: Percent,
      tone: "bg-amber-50 text-amber-600",
    },
    {
      label: "Rata-rata sampai kembali",
      value: formatDuration(s.avgHoursToReturn),
      icon: Clock,
      tone: "bg-violet-50 text-violet-600",
    },
    {
      label: "Laporan aktif (hilang · temuan)",
      value: `${n(s.activeLost)} · ${n(s.activeFound)}`,
      icon: FileSearch,
      tone: "bg-brand-50 text-brand-600",
    },
    {
      label: "Klaim menunggu keputusan",
      value: n(s.claimsToDecide),
      icon: ClipboardCheck,
      tone:
        s.claimsToDecide > 0
          ? "bg-rose-50 text-rose-600"
          : "bg-slate-100 text-slate-500",
    },
    {
      label: "Pengguna terdaftar",
      value: n(s.users),
      icon: Users,
      tone: "bg-slate-100 text-slate-600",
    },
  ];
  const maxCategory = s.topCategories[0]?.count ?? 0;
  const last14 = s.daily.reduce(
    (acc, d) => ({ lost: acc.lost + d.lost, found: acc.found + d.found }),
    { lost: 0, found: 0 },
  );

  return (
    <div className="space-y-5">
      {s.hasDemo && (
        <p className="-mt-2 text-right text-[11px] font-medium text-amber-600">
          * Statistik masih menghitung data demo/uji coba.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label} className="flex items-center gap-3 p-3.5">
            <span
              className={cn(
                "flex size-9 shrink-0 items-center justify-center rounded-lg",
                c.tone,
              )}
            >
              <c.icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
                {c.value}
              </p>
              <p className="text-[11px] leading-tight font-medium text-slate-500">
                {c.label}
              </p>
            </div>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
              Laporan 14 hari terakhir
            </h2>
            <div className="flex items-center gap-3 text-xs font-medium text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-brand-500" />
                Hilang ({last14.lost})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-amber-400" />
                Temuan ({last14.found})
              </span>
            </div>
          </div>
          <DailyBars days={s.daily} />
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-sm font-bold tracking-wide text-slate-900 uppercase">
            Kategori terbanyak
          </h2>
          {s.topCategories.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">
              Belum ada data.
            </p>
          ) : (
            <div className="space-y-2.5">
              {s.topCategories.map((c) => (
                <BarRow
                  key={c.label}
                  label={c.label}
                  count={c.count}
                  max={maxCategory}
                  color="bg-brand-500"
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-bold tracking-wide text-slate-900 uppercase">
          Barang di pos
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {s.posts.map((p) => (
            <Link
              key={p.id}
              href={`/petugas?pos=${p.id}`}
              className="group rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-200/70 transition hover:ring-brand-300"
            >
              <p className="flex items-center justify-between gap-2 text-sm font-semibold text-slate-800 group-hover:text-brand-700">
                <span className="truncate">{p.name}</span>
                {!p.isActive && (
                  <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
                    NONAKTIF
                  </span>
                )}
              </p>
              <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                {(
                  [
                    ["Disimpan", p.stored, "text-slate-900"],
                    [
                      "Diantar",
                      p.pending,
                      p.pending ? "text-amber-600" : "text-slate-900",
                    ],
                    [
                      "Siap diambil",
                      p.readyForPickup,
                      p.readyForPickup ? "text-emerald-600" : "text-slate-900",
                    ],
                  ] as const
                ).map(([label, value, color]) => (
                  <div key={label}>
                    <p className={cn("text-lg font-extrabold", color)}>
                      {value}
                    </p>
                    <p className="text-[11px] text-slate-400">{label}</p>
                  </div>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
