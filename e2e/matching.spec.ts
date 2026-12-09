import { expect, test } from "@playwright/test";
import { computeMatch } from "@/lib/matching/engine";
import { MATCH_SAVE_THRESHOLD } from "@/lib/constants";
import type { FoundReport, LostReport } from "@/lib/types";

const lost: LostReport = {
  id: "lost-wallet",
  user_id: "owner",
  item_name: "Dompet lipat hitam",
  category: "wallet",
  color: "Hitam",
  brand: "Merek Uji",
  model: "Lipat dua",
  material: "Kulit",
  description: "Dompet kulit hitam dengan stiker bintang ungu",
  unique_features: "stiker bintang ungu",
  location_name: "Perpustakaan Kampus Uji",
  latitude: null,
  longitude: null,
  image_url: null,
  status: "ACTIVE",
  is_demo: true,
  created_at: "2026-12-01T08:00:00Z",
  updated_at: "2026-12-01T08:00:00Z",
  lost_date: "2026-12-01",
  lost_time: "08:00",
};

const sameItem: FoundReport = {
  ...lost,
  id: "found-wallet",
  user_id: "finder",
  found_date: "2026-12-01",
  found_time: "08:30",
  private_verification_info: "Stiker bintang ungu di saku dalam",
  custody: "FINDER",
  post_id: null,
  custody_received_by: null,
  custody_received_at: null,
};

test("pencocokan tanpa AI memberi peringkat tertinggi pada barang yang sama", () => {
  const similarItem: FoundReport = {
    ...sameItem,
    item_name: "Dompet kartu hitam",
    brand: "Merek Lain",
    model: "Dompet kartu",
    material: "Kain",
    description: "Dompet kain hitam untuk kartu dengan kancing perak",
    unique_features: "kancing perak",
  };
  const unrelatedItem: FoundReport = {
    ...sameItem,
    item_name: "Payung merah",
    category: "umbrella",
    color: "Merah",
    brand: null,
    model: "Payung panjang",
    material: "Nilon",
    description: "Payung merah dengan gagang kayu",
    unique_features: "gagang kayu",
    location_name: "Lapangan Olahraga Kota",
    found_date: "2026-12-06",
  };

  const correct = computeMatch(lost, null, sameItem, null);
  const similar = computeMatch(lost, null, similarItem, null);
  const unrelated = computeMatch(lost, null, unrelatedItem, null);

  expect(correct.finalScore).toBeGreaterThanOrEqual(MATCH_SAVE_THRESHOLD);
  expect(correct.finalScore).toBeGreaterThan(similar.finalScore);
  expect(similar.finalScore).toBeGreaterThan(unrelated.finalScore);
  expect(unrelated.finalScore).toBeLessThan(MATCH_SAVE_THRESHOLD);
});
