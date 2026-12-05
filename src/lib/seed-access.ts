import { createHash, timingSafeEqual } from "node:crypto";

export type SeedAccessInput = {
  method: string;
  isDev: boolean;
  configuredSecret: string | undefined;
  headerSecret: string | null;
  querySecret: string | null;
};

export type SeedAccess =
  | { ok: true }
  | { ok: false; status: 403 | 404; error: string };

function secretsMatch(provided: string, expected: string): boolean {
  // Hash first so both buffers have equal length for timingSafeEqual.
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Production only accepts POST with the `x-seed-secret` header, so the secret
 * never ends up in URLs or access logs. Development also allows `?secret=`
 * for convenience.
 */
export function checkSeedAccess(input: SeedAccessInput): SeedAccess {
  const { method, isDev, configuredSecret, headerSecret, querySecret } = input;

  if (!isDev) {
    if (method !== "POST" || !configuredSecret) {
      return { ok: false, status: 404, error: "Not found" };
    }
    if (!headerSecret || !secretsMatch(headerSecret, configuredSecret)) {
      return { ok: false, status: 403, error: "Forbidden" };
    }
    return { ok: true };
  }

  if (!configuredSecret) return { ok: true };
  const provided = headerSecret ?? querySecret;
  if (!provided || !secretsMatch(provided, configuredSecret)) {
    return {
      ok: false,
      status: 403,
      error: "Sertakan header x-seed-secret atau ?secret=<SEED_SECRET> sesuai .env.local",
    };
  }
  return { ok: true };
}
