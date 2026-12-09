import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

const DB_TIMEOUT_MS = 8_000;

/**
 * Health check untuk pemantauan uptime (GitHub Actions `uptime.yml`).
 * Melakukan query ringan ke database sehingga sekaligus menjaga project
 * Supabase free tier tetap aktif. Tidak mengembalikan data apa pun.
 */
export async function GET() {
  const started = Date.now();
  let db = false;
  try {
    const query = supabaseAdmin().from("posts").select("id").limit(1);
    const timeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("timeout")), DB_TIMEOUT_MS),
    );
    const { error } = await Promise.race([query, timeout]);
    db = !error;
    if (error) console.error("[health] database error:", error.message);
  } catch (err) {
    console.error("[health] database tidak merespons:", err);
  }

  return NextResponse.json(
    { status: db ? "ok" : "degraded", db, ms: Date.now() - started },
    { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
