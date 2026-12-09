import { supabaseAdmin } from "@/lib/supabase/admin";
import type { Claim, FoundReport, LostReport } from "@/lib/types";

const OPEN_STATUSES = [
  "ACTIVE",
  "MATCH_FOUND",
  "CLAIMED",
  "VERIFICATION",
  "HANDOVER",
];

export interface PostClaimItem {
  claim: Claim;
  lost: LostReport;
  found: FoundReport;
  claimantName: string;
}

export interface OfficerOverview {
  pending: Array<FoundReport & { finderName: string }>;
  inventory: FoundReport[];
  toDecide: PostClaimItem[];
  readyForPickup: PostClaimItem[];
}

/** Data dashboard Pos Satpam; postId = saring satu pos (opsional). */
export async function getOfficerOverview(
  postId?: string,
): Promise<OfficerOverview> {
  const db = supabaseAdmin();
  const byPost = <T extends { eq: (c: string, v: string) => T }>(q: T) =>
    postId ? q.eq("post_id", postId) : q;

  const [{ data: pendingRaw }, { data: inventoryRaw }] = await Promise.all([
    byPost(
      db
        .from("found_reports")
        .select("*")
        .eq("custody", "PENDING_POST")
        .in("status", OPEN_STATUSES),
    ).order("created_at", { ascending: true }),
    byPost(
      db
        .from("found_reports")
        .select("*")
        .eq("custody", "POST")
        .in("status", OPEN_STATUSES),
    ).order("custody_received_at", { ascending: false }),
  ]);
  const pendingReports = (pendingRaw ?? []) as FoundReport[];
  const inventory = (inventoryRaw ?? []) as FoundReport[];

  const empty = { toDecide: [], readyForPickup: [] };
  const claimsPart =
    inventory.length === 0 ? empty : await getPostClaims(inventory);

  const finderIds = Array.from(new Set(pendingReports.map((r) => r.user_id)));
  const names = await profileNames(finderIds);

  return {
    pending: pendingReports.map((r) => ({
      ...r,
      finderName: names.get(r.user_id) ?? "Penemu",
    })),
    inventory,
    ...claimsPart,
  };
}

async function getPostClaims(
  inventory: FoundReport[],
): Promise<Pick<OfficerOverview, "toDecide" | "readyForPickup">> {
  const db = supabaseAdmin();
  const foundById = new Map(inventory.map((r) => [r.id, r]));
  const { data: matchesRaw } = await db
    .from("matches")
    .select("id, lost_report_id, found_report_id")
    .in("found_report_id", Array.from(foundById.keys()));
  const matches = (matchesRaw ?? []) as Array<{
    id: string;
    lost_report_id: string;
    found_report_id: string;
  }>;
  if (matches.length === 0) return { toDecide: [], readyForPickup: [] };

  const { data: claimsRaw } = await db
    .from("claims")
    .select("*")
    .in(
      "match_id",
      matches.map((m) => m.id),
    )
    .in("status", ["SUBMITTED", "UNDER_VERIFICATION", "APPROVED", "HANDOVER"])
    .order("updated_at", { ascending: true });
  const claims = (claimsRaw ?? []) as Claim[];
  if (claims.length === 0) return { toDecide: [], readyForPickup: [] };

  const matchById = new Map(matches.map((m) => [m.id, m]));
  const lostIds = Array.from(
    new Set(claims.map((c) => matchById.get(c.match_id)!.lost_report_id)),
  );
  const [{ data: lostRaw }, names] = await Promise.all([
    db.from("lost_reports").select("*").in("id", lostIds),
    profileNames(Array.from(new Set(claims.map((c) => c.claimant_id)))),
  ]);
  const lostById = new Map(
    ((lostRaw ?? []) as LostReport[]).map((r) => [r.id, r]),
  );

  const toDecide: PostClaimItem[] = [];
  const readyForPickup: PostClaimItem[] = [];
  for (const claim of claims) {
    const match = matchById.get(claim.match_id)!;
    const lost = lostById.get(match.lost_report_id);
    const found = foundById.get(match.found_report_id);
    if (!lost || !found) continue;
    const item = {
      claim,
      lost,
      found,
      claimantName: names.get(claim.claimant_id) ?? "Pengklaim",
    };
    if (claim.status === "APPROVED" || claim.status === "HANDOVER")
      readyForPickup.push(item);
    else toDecide.push(item);
  }
  return { toDecide, readyForPickup };
}

async function profileNames(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data } = await supabaseAdmin()
    .from("profiles")
    .select("id, full_name")
    .in("id", ids);
  return new Map(
    ((data ?? []) as Array<{ id: string; full_name: string }>).map((p) => [
      p.id,
      p.full_name,
    ]),
  );
}
