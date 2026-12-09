// Aturan hak akses untuk barang temuan yang disimpan di pos petugas.
// Fungsi murni (tanpa database) agar mudah diuji.

import type { Custody, UserRole } from "./types";

export const CUSTODY_LABEL: Record<Custody, string> = {
  FINDER: "Dipegang penemu",
  PENDING_POST: "Menunggu diterima pos",
  POST: "Disimpan di pos",
};

/** Petugas pos atau admin. */
export function isStaff(role: UserRole | null | undefined): boolean {
  return role === "officer" || role === "admin";
}

/** Halaman awal untuk admin/petugas; null untuk mahasiswa (dashboard). */
export function staffHomePath(
  role: UserRole | null | undefined,
): "/admin" | "/petugas" | null {
  if (role === "admin") return "/admin";
  if (role === "officer") return "/petugas";
  return null;
}

/** Siapa yang bertindak sebagai "pihak penemu" (menilai klaim, menyerahkan
 *  barang): penemu sendiri, atau — bila barang sudah di pos — petugas. */
export function canActAsFinder(
  found: { user_id: string; custody: Custody },
  userId: string,
  role: UserRole | null | undefined,
): boolean {
  if (found.custody === "POST") return isStaff(role);
  return found.user_id === userId;
}

/** Petugas boleh melihat detail barang yang dititipkan/disimpan di pos. */
export function staffCanView(
  found: { custody: Custody },
  role: UserRole | null | undefined,
): boolean {
  return isStaff(role) && found.custody !== "FINDER";
}

/** Normalisasi 4 karakter terakhir NIM/KTP untuk bukti serah terima. */
export function normalizeIdLast4(raw: string): string | null {
  const cleaned = raw.replace(/[^0-9A-Za-z]/g, "").toUpperCase();
  if (cleaned.length < 4) return null;
  return cleaned.slice(-4);
}
