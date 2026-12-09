// Reverse geocoding: koordinat GPS -> nama tempat yang mudah dibaca.
// Memakai Nominatim (OpenStreetMap) lewat proxy server Temuin, mengikuti
// kebijakan https://operations.osmfoundation.org/policies/nominatim/ :
// maks. 1 request/detik untuk seluruh aplikasi, User-Agent yang jelas,
// hasil di-cache, alamat layanan bisa diganti lewat env (NOMINATIM_URL),
// dan atribusi "© OpenStreetMap contributors" ditampilkan di form.

export type NominatimAddress = Record<string, string | undefined>;

export interface NominatimReverse {
  name?: string;
  display_name?: string;
  address?: NominatimAddress;
  error?: string;
}

const MAX_NAME_LENGTH = 160; // sama dengan batas location_name di validation.ts

const POI_KEYS = [
  "amenity",
  "building",
  "university",
  "college",
  "school",
  "office",
  "shop",
  "tourism",
  "leisure",
  "historic",
];
const AREA_KEYS = [
  "neighbourhood",
  "quarter",
  "suburb",
  "village",
  "hamlet",
  "city_district",
];
const CITY_KEYS = ["city", "town", "municipality", "county", "regency"];

function firstOf(address: NominatimAddress, keys: string[]): string | null {
  for (const key of keys) {
    const value = address[key]?.trim();
    if (value) return value;
  }
  return null;
}

/** Susun nama lokasi singkat: "<tempat>, <jalan>, <kelurahan>, <kota>". */
export function formatPlaceName(result: NominatimReverse): string | null {
  if (!result || result.error) return null;
  const address = result.address ?? {};
  const parts = [
    result.name?.trim() || firstOf(address, POI_KEYS),
    address.road?.trim() || null,
    firstOf(address, AREA_KEYS),
    firstOf(address, CITY_KEYS),
  ];

  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    if (!part) continue;
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }

  let name = unique.join(", ");
  if (!name && result.display_name) {
    name = result.display_name.split(",").slice(0, 4).join(",").trim();
  }
  if (name.length > MAX_NAME_LENGTH) {
    const cut = name.slice(0, MAX_NAME_LENGTH);
    name = cut.slice(
      0,
      cut.lastIndexOf(",") > 0 ? cut.lastIndexOf(",") : cut.length,
    );
  }
  return name.length >= 3 ? name : null;
}

/** Kunci cache: dibulatkan ke 4 desimal (±11 meter). */
export function coordinateCacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export function isValidCoordinate(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}

const CACHE_TTL_MS = 24 * 60 * 60_000;
const CACHE_MAX_ENTRIES = 500;
const cache = new Map<string, { name: string | null; at: number }>();

// Antrean global: jarak antar-request ke Nominatim minimal 1,1 detik.
// Bila antrean sudah lebih dari 4 detik, request ditolak (pengguna bisa
// mengetik lokasi manual) daripada menunggu lama.
const MIN_INTERVAL_MS = 1_100;
const MAX_QUEUE_WAIT_MS = 4_000;
let nextSlotAt = 0;

async function waitForSlot(): Promise<boolean> {
  const now = Date.now();
  const slot = Math.max(now, nextSlotAt);
  if (slot - now > MAX_QUEUE_WAIT_MS) return false;
  nextSlotAt = slot + MIN_INTERVAL_MS;
  if (slot > now) await new Promise((r) => setTimeout(r, slot - now));
  return true;
}

function serviceUrl(): string | null {
  const raw = process.env.NOMINATIM_URL?.trim();
  if (raw === "off") return null;
  return (raw || "https://nominatim.openstreetmap.org").replace(/\/+$/, "");
}

export type ReverseGeocodeOutcome =
  | { status: "ok"; name: string }
  | { status: "not_found" }
  | { status: "busy" }
  | { status: "unavailable" };

/** SERVER-SIDE ONLY. Ubah koordinat menjadi nama tempat (dengan cache). */
export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<ReverseGeocodeOutcome> {
  const base = serviceUrl();
  if (!base) return { status: "unavailable" };

  const key = coordinateCacheKey(lat, lng);
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    return cached.name
      ? { status: "ok", name: cached.name }
      : { status: "not_found" };
  }

  if (!(await waitForSlot())) return { status: "busy" };

  const params = new URLSearchParams({
    format: "jsonv2",
    lat: lat.toFixed(6),
    lon: lng.toFixed(6),
    zoom: "18",
    addressdetails: "1",
    "accept-language": "id",
  });
  const email = process.env.NOMINATIM_EMAIL?.trim();
  if (email) params.set("email", email);

  try {
    const res = await fetch(`${base}/reverse?${params}`, {
      headers: {
        "User-Agent":
          "Temuin/1.0 (lost & found kampus; https://github.com/Emil-02/Temuin)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(6_000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error(`[geocode] HTTP ${res.status}`);
      return { status: res.status === 429 ? "busy" : "unavailable" };
    }
    const name = formatPlaceName((await res.json()) as NominatimReverse);
    if (cache.size >= CACHE_MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    cache.set(key, { name, at: Date.now() });
    return name ? { status: "ok", name } : { status: "not_found" };
  } catch (err) {
    console.error("[geocode] gagal:", err);
    return { status: "unavailable" };
  }
}
