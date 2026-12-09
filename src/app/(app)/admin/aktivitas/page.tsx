import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Claim, FoundReport, LostReport } from "@/lib/types";
import { categoryLabel } from "@/lib/constants";
import { formatDateTime } from "@/lib/utils";
import { Card, ClaimStatusBadge, ReportStatusBadge } from "@/components/ui";

export const metadata: Metadata = { title: "Admin · Aktivitas" };

const LIMIT = 6;

function ActivityCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5">
      <h2 className="mb-3 text-sm font-bold tracking-wide text-slate-900 uppercase">
        {title}
      </h2>
      {empty ? (
        <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
          Belum ada data.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">{children}</ul>
      )}
    </Card>
  );
}

export default async function AdminActivityPage() {
  await requireAdmin();
  const db = supabaseAdmin();
  const [lostRes, foundRes, claimsRes] = await Promise.all([
    db
      .from("lost_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    db
      .from("found_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
    db
      .from("claims")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(LIMIT),
  ]);
  const lost = (lostRes.data ?? []) as LostReport[];
  const found = (foundRes.data ?? []) as FoundReport[];
  const claims = (claimsRes.data ?? []) as Claim[];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <ActivityCard title="Laporan Hilang" empty={lost.length === 0}>
        {lost.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="min-w-0">
              <Link
                href={`/reports/${r.id}?t=lost`}
                className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700"
              >
                {r.item_name}
              </Link>
              <p className="text-xs text-slate-400">
                {categoryLabel(r.category)} • {formatDateTime(r.created_at)}
              </p>
            </div>
            <ReportStatusBadge status={r.status} type="LOST" />
          </li>
        ))}
      </ActivityCard>

      <ActivityCard title="Laporan Temuan" empty={found.length === 0}>
        {found.map((r) => (
          <li
            key={r.id}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="min-w-0">
              <Link
                href={`/reports/${r.id}?t=found`}
                className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700"
              >
                {r.item_name}
              </Link>
              <p className="text-xs text-slate-400">
                {categoryLabel(r.category)} • {formatDateTime(r.created_at)}
              </p>
            </div>
            <ReportStatusBadge status={r.status} type="FOUND" />
          </li>
        ))}
      </ActivityCard>

      <ActivityCard title="Klaim" empty={claims.length === 0}>
        {claims.map((c) => (
          <li
            key={c.id}
            className="flex items-center justify-between gap-3 py-2.5"
          >
            <div className="min-w-0">
              <Link
                href={`/claims/${c.id}`}
                className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700"
              >
                Klaim {c.id.slice(0, 8)}…
              </Link>
              <p className="text-xs text-slate-400">
                {formatDateTime(c.created_at)}
                {c.verification_score !== null &&
                  ` • verifikasi ${Math.round(Number(c.verification_score))}%`}
              </p>
            </div>
            <ClaimStatusBadge status={c.status} />
          </li>
        ))}
      </ActivityCard>
    </div>
  );
}
