"use server";

import { requireUser } from "@/lib/auth";
import { isValidCoordinate, reverseGeocode } from "@/lib/geocode";
import { rateLimit } from "@/lib/rate-limit";

export type ReverseGeocodeResult =
  { ok: true; name: string } | { ok: false; error: string };

/** Nama tempat dari koordinat GPS perangkat (tombol "Lokasi saya"). */
export async function reverseGeocodeAction(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeResult> {
  const user = await requireUser();
  if (!isValidCoordinate(lat, lng)) {
    return { ok: false, error: "Koordinat tidak valid." };
  }
  if (!rateLimit(`geocode:${user.id}`, 10, 10 * 60_000)) {
    return {
      ok: false,
      error: "Terlalu sering mengambil lokasi. Ketik nama lokasi manual.",
    };
  }

  const result = await reverseGeocode(lat, lng);
  switch (result.status) {
    case "ok":
      return { ok: true, name: result.name };
    case "not_found":
      return {
        ok: false,
        error: "Nama tempat tidak ditemukan. Ketik nama lokasi manual.",
      };
    case "busy":
      return {
        ok: false,
        error: "Layanan lokasi sedang sibuk. Coba lagi atau ketik manual.",
      };
    default:
      return {
        ok: false,
        error: "Layanan lokasi tidak tersedia. Ketik nama lokasi manual.",
      };
  }
}
