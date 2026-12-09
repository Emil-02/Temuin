import { supabaseAdmin } from "@/lib/supabase/admin";
import { categoryLabel } from "@/lib/constants";
import { getOfficerOverview } from "@/lib/officer";
import { listPosts } from "@/lib/posts";
import type { ReportStatus } from "@/lib/types";

const DONE: ReportStatus[] = ["RETURNED", "CLOSED"];
const DAYS = 14;
const TZ = "Asia/Makassar";

export interface DailyCount {
  date: string;
  label: string;
  lost: number;
  found: number;
}

export interface PostLoad {
  id: string;
  name: string;
  isActive: boolean;
  stored: number;
  pending: number;
  readyForPickup: number;
}

export interface AdminStats {
  users: number;
  lostTotal: number;
  foundTotal: number;
  returned: number;
  /** Persen laporan kehilangan yang berakhir RETURNED (sama dengan /impact). */
  recoveryRate: number;
  activeLost: number;
  activeFound: number;
  claimsToDecide: number;
  avgHoursToReturn: number | null;
  hasDemo: boolean;
  daily: DailyCount[];
  posts: PostLoad[];
  topCategories: Array<{ label: string; count: number }>;
}

const dayKey = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dayLabel = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  day: "numeric",
  month: "short",
});

export async function getAdminStats(): Promise<AdminStats> {
  const db = supabaseAdmin();
  const [users, lostRes, foundRes, claimsRes, posts, overview] =
    await Promise.all([
      db.from("profiles").select("id", { count: "exact", head: true }),
      db
        .from("lost_reports")
        .select("id, category, status, is_demo, created_at"),
      db
        .from("found_reports")
        .select("id, category, status, is_demo, created_at"),
      db
        .from("claims")
        .select("id, match_id, status, handed_over_at, updated_at"),
      listPosts(),
      getOfficerOverview(),
    ]);

  type Row = {
    id: string;
    category: string;
    status: ReportStatus;
    is_demo: boolean;
    created_at: string;
  };
  const lost = (lostRes.data ?? []) as Row[];
  const found = (foundRes.data ?? []) as Row[];
  const claims = (claimsRes.data ?? []) as Array<{
    id: string;
    match_id: string;
    status: string;
    handed_over_at: string | null;
    updated_at: string;
  }>;

  const returned = lost.filter((r) => r.status === "RETURNED").length;

  // Laporan per hari (zona WITA), 14 hari terakhir termasuk hari ini.
  const daily: DailyCount[] = [];
  const index = new Map<string, DailyCount>();
  for (let i = DAYS - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000);
    const entry = {
      date: dayKey.format(d),
      label: dayLabel.format(d),
      lost: 0,
      found: 0,
    };
    daily.push(entry);
    index.set(entry.date, entry);
  }
  for (const r of lost) {
    const e = index.get(dayKey.format(new Date(r.created_at)));
    if (e) e.lost++;
  }
  for (const r of found) {
    const e = index.get(dayKey.format(new Date(r.created_at)));
    if (e) e.found++;
  }

  const categories = new Map<string, number>();
  for (const r of [...lost, ...found])
    categories.set(r.category, (categories.get(r.category) ?? 0) + 1);
  const topCategories = [...categories.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([key, count]) => ({ label: categoryLabel(key), count }));

  // Rata-rata waktu dari laporan kehilangan dibuat sampai barang diserahkan.
  let avgHoursToReturn: number | null = null;
  const completed = claims.filter((c) => c.status === "COMPLETED");
  if (completed.length > 0) {
    const { data: matchRows } = await db
      .from("matches")
      .select("id, lost_report_id")
      .in(
        "id",
        completed.map((c) => c.match_id),
      );
    const lostCreated = new Map(lost.map((r) => [r.id, r.created_at]));
    const lostByMatch = new Map(
      ((matchRows ?? []) as Array<{ id: string; lost_report_id: string }>).map(
        (m) => [m.id, lostCreated.get(m.lost_report_id)],
      ),
    );
    const hours = completed
      .map((c) => {
        const start = lostByMatch.get(c.match_id);
        if (!start) return null;
        const end = c.handed_over_at ?? c.updated_at;
        return (Date.parse(end) - Date.parse(start)) / 3_600_000;
      })
      .filter((h): h is number => h !== null && h >= 0);
    if (hours.length > 0)
      avgHoursToReturn = hours.reduce((a, b) => a + b, 0) / hours.length;
  }

  const postLoad = new Map<string, PostLoad>(
    posts.map((p) => [
      p.id,
      {
        id: p.id,
        name: p.name,
        isActive: p.is_active,
        stored: 0,
        pending: 0,
        readyForPickup: 0,
      },
    ]),
  );
  for (const r of overview.inventory) {
    const p = r.post_id ? postLoad.get(r.post_id) : undefined;
    if (p) p.stored++;
  }
  for (const r of overview.pending) {
    const p = r.post_id ? postLoad.get(r.post_id) : undefined;
    if (p) p.pending++;
  }
  for (const item of overview.readyForPickup) {
    const p = item.found.post_id ? postLoad.get(item.found.post_id) : undefined;
    if (p) p.readyForPickup++;
  }

  return {
    users: users.count ?? 0,
    lostTotal: lost.length,
    foundTotal: found.length,
    returned,
    recoveryRate: lost.length > 0 ? (returned / lost.length) * 100 : 0,
    activeLost: lost.filter((r) => !DONE.includes(r.status)).length,
    activeFound: found.filter((r) => !DONE.includes(r.status)).length,
    claimsToDecide: claims.filter((c) =>
      ["SUBMITTED", "UNDER_VERIFICATION"].includes(c.status),
    ).length,
    avgHoursToReturn,
    hasDemo: [...lost, ...found].some((r) => r.is_demo),
    daily,
    posts: [...postLoad.values()],
    topCategories,
  };
}
