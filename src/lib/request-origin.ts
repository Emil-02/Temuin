/** Origin publik permintaan (mis. https://temuin-kohl.vercel.app).
 *  Di belakang proxy (Vercel, nginx) memakai X-Forwarded-*; Next.js juga
 *  mengisi header ini saat `next dev`/`next start` diakses langsung. */
export function requestOrigin(headers: Headers): string {
  const host =
    headers.get("x-forwarded-host")?.split(",")[0]?.trim() ||
    headers.get("host") ||
    "localhost:3000";
  const proto =
    headers.get("x-forwarded-proto")?.split(",")[0]?.trim() ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1")
      ? "http"
      : "https");
  return `${proto}://${host}`;
}
