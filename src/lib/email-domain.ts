// Pembatasan pendaftaran ke domain email tertentu (mis. email kampus).
// ALLOWED_EMAIL_DOMAINS="unismuh.ac.id" mengizinkan @unismuh.ac.id dan
// semua subdomainnya (mis. @student.unismuh.ac.id). Kosong = semua domain.

export function parseEmailDomains(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((d) => d.trim().toLowerCase().replace(/^@/, ""))
    .filter(Boolean);
}

export function allowedEmailDomains(): string[] {
  return parseEmailDomains(process.env.ALLOWED_EMAIL_DOMAINS);
}

export function isAllowedEmail(email: string, domains: string[]): boolean {
  if (domains.length === 0) return true;
  const at = email.lastIndexOf("@");
  if (at < 0) return false;
  const domain = email
    .slice(at + 1)
    .trim()
    .toLowerCase();
  return domains.some((d) => domain === d || domain.endsWith(`.${d}`));
}

/** Teks contoh untuk UI, mis. "@unismuh.ac.id / @student.unismuh.ac.id". */
export function describeEmailDomains(domains: string[]): string {
  return domains.map((d) => `@${d}`).join(" / ");
}
