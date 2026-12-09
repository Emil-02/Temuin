import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ClipboardCheck,
  Inbox,
  PackagePlus,
  PackageSearch,
  Warehouse,
} from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { listPosts } from "@/lib/posts";
import { getOfficerOverview, type PostClaimItem } from "@/lib/officer";
import { categoryLabel } from "@/lib/constants";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import {
  ButtonLink,
  Card,
  ClaimStatusBadge,
  PageHeader,
  ReportStatusBadge,
} from "@/components/ui";
import { ReceiveAtPostButton } from "@/components/custody-panel";

export const metadata: Metadata = { title: "Pos Satpam" };

function Section({
  title,
  icon,
  count,
  empty,
  highlight,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  count: number;
  empty: string;
  highlight?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card
      className={cn("p-5", highlight && count > 0 && "ring-2 ring-amber-300")}
    >
      <h2 className="mb-3 flex items-center gap-2 text-sm font-bold tracking-wide text-slate-900 uppercase">
        {icon}
        {title}
        <span
          className={cn(
            "ml-auto rounded-full px-2 py-0.5 text-xs font-bold",
            count > 0 && highlight
              ? "bg-amber-100 text-amber-800"
              : "bg-slate-100 text-slate-500",
          )}
        >
          {count}
        </span>
      </h2>
      {count === 0 ? (
        <p className="rounded-xl bg-slate-50 px-4 py-5 text-center text-sm text-slate-400">
          {empty}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">{children}</ul>
      )}
    </Card>
  );
}

function ClaimRow({
  item,
  postName,
  cta,
}: {
  item: PostClaimItem;
  postName: string;
  cta: string;
}) {
  const score = item.claim.verification_score;
  return (
    <li>
      <Link
        href={`/claims/${item.claim.id}`}
        className="group flex items-center gap-3 py-3"
      >
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-800 group-hover:text-brand-700">
            {item.found.item_name}
          </p>
          <p className="text-xs text-slate-500">
            {item.claimantName} • {postName}
            {score !== null && ` • verifikasi ${Math.round(Number(score))}%`}
          </p>
        </div>
        <ClaimStatusBadge status={item.claim.status} />
        <span className="hidden text-xs font-semibold text-brand-600 sm:inline">
          {cta}
        </span>
        <ArrowRight className="size-4 shrink-0 text-slate-300 group-hover:text-brand-600" />
      </Link>
    </li>
  );
}

export default async function OfficerPage({
  searchParams,
}: {
  searchParams: Promise<{ pos?: string }>;
}) {
  await requireStaff();
  const { pos } = await searchParams;
  const posts = await listPosts();
  const selected = posts.find((p) => p.id === pos) ?? null;
  const overview = await getOfficerOverview(selected?.id);
  const postName = (id: string | null) =>
    posts.find((p) => p.id === id)?.name ?? "Pos";

  return (
    <div className="space-y-6 animate-fade-up">
      <PageHeader
        title="Pos Satpam"
        description="Kelola barang temuan yang dititipkan atau disimpan di pos, putuskan klaim, dan catat serah terima."
        action={
          <ButtonLink href="/report/found" variant="amber" size="md">
            <PackagePlus className="size-4" />
            Catat Barang Temuan
          </ButtonLink>
        }
      />

      <nav className="flex flex-wrap gap-2" aria-label="Saring per pos">
        {[{ id: "", name: "Semua pos" }, ...posts].map((p) => {
          const active = (selected?.id ?? "") === p.id;
          return (
            <Link
              key={p.id || "all"}
              href={p.id ? `/petugas?pos=${p.id}` : "/petugas"}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition",
                active
                  ? "bg-brand-600 text-white ring-brand-600"
                  : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300",
              )}
            >
              {p.name}
            </Link>
          );
        })}
      </nav>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section
          title="Klaim perlu diputuskan"
          icon={<ClipboardCheck className="size-4 text-brand-500" />}
          count={overview.toDecide.length}
          empty="Belum ada klaim baru."
          highlight
        >
          {overview.toDecide.map((item) => (
            <ClaimRow
              key={item.claim.id}
              item={item}
              postName={postName(item.found.post_id)}
              cta={
                item.claim.status === "UNDER_VERIFICATION"
                  ? "Putuskan"
                  : "Lihat"
              }
            />
          ))}
        </Section>

        <Section
          title="Siap diambil pemilik"
          icon={<PackageSearch className="size-4 text-emerald-500" />}
          count={overview.readyForPickup.length}
          empty="Tidak ada barang yang menunggu diambil."
          highlight
        >
          {overview.readyForPickup.map((item) => (
            <ClaimRow
              key={item.claim.id}
              item={item}
              postName={postName(item.found.post_id)}
              cta="Serah terima"
            />
          ))}
        </Section>
      </div>

      <Section
        title="Menunggu diterima di pos"
        icon={<Inbox className="size-4 text-amber-500" />}
        count={overview.pending.length}
        empty="Tidak ada barang titipan yang sedang diantar."
        highlight
      >
        {overview.pending.map((r) => (
          <li
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-3 py-3"
          >
            <div className="min-w-0">
              <Link
                href={`/reports/${r.id}?t=found`}
                className="block truncate text-sm font-semibold text-slate-800 hover:text-brand-700"
              >
                {r.item_name}
              </Link>
              <p className="text-xs text-slate-500">
                Dari {r.finderName} • ke {postName(r.post_id)} • dilaporkan{" "}
                {formatDateTime(r.created_at)}
              </p>
            </div>
            <ReceiveAtPostButton
              reportId={r.id}
              postName={postName(r.post_id)}
            />
          </li>
        ))}
      </Section>

      <Section
        title={`Inventaris ${selected ? selected.name : "semua pos"}`}
        icon={<Warehouse className="size-4 text-slate-500" />}
        count={overview.inventory.length}
        empty="Belum ada barang yang disimpan di pos."
      >
        {overview.inventory.map((r) => (
          <li key={r.id}>
            <Link
              href={`/reports/${r.id}?t=found`}
              className="group flex items-center gap-3 py-3"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-slate-800 group-hover:text-brand-700">
                  {r.item_name}
                </p>
                <p className="text-xs text-slate-500">
                  {categoryLabel(r.category)} • {postName(r.post_id)} • diterima{" "}
                  {r.custody_received_at
                    ? formatDate(r.custody_received_at)
                    : "-"}
                </p>
              </div>
              <ReportStatusBadge status={r.status} type="FOUND" />
              <ArrowRight className="size-4 shrink-0 text-slate-300 group-hover:text-brand-600" />
            </Link>
          </li>
        ))}
      </Section>
    </div>
  );
}
