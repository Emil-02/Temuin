// Backup data Temuin dari Supabase lewat API (service role):
//   - ekspor semua tabel public + daftar akun → <dir>/data-<tanggal>.json.gz
//   - salin foto laporan yang belum ada → <dir>/storage/<path>
//
// Dipanggil oleh backup.sh (systemd timer). Butuh env:
//   NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BACKUP_DIR
import { createWriteStream } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { Readable } from "node:stream";
import { createGzip } from "node:zlib";
import { createClient } from "@supabase/supabase-js";

const TABLES = [
  "profiles",
  "posts",
  "lost_reports",
  "found_reports",
  "report_images",
  "ai_analysis",
  "matches",
  "claims",
  "claim_verifications",
  "conversations",
  "messages",
  "notifications",
  "report_status_history",
];
const BUCKET = "report-images";
const PAGE = 1000;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const dir = process.env.BACKUP_DIR;
if (!url || !key || !dir) {
  console.error(
    "NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BACKUP_DIR wajib",
  );
  process.exit(2);
}
const db = createClient(url, key, { auth: { persistSession: false } });

async function exportTable(table) {
  const rows = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from(table)
      .select("*")
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(from, from + PAGE - 1);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

async function exportUsers() {
  const users = [];
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({
      page,
      perPage: PAGE,
    });
    if (error) throw new Error(`auth.users: ${error.message}`);
    users.push(
      ...data.users.map((u) => ({
        id: u.id,
        email: u.email,
        email_confirmed_at: u.email_confirmed_at,
        created_at: u.created_at,
        last_sign_in_at: u.last_sign_in_at,
        user_metadata: u.user_metadata,
      })),
    );
    if (data.users.length < PAGE) return users;
  }
}

async function listObjects(prefix = "") {
  const paths = [];
  for (let offset = 0; ; offset += PAGE) {
    const { data, error } = await db.storage
      .from(BUCKET)
      .list(prefix, {
        limit: PAGE,
        offset,
        sortBy: { column: "name", order: "asc" },
      });
    if (error) throw new Error(`storage list ${prefix}: ${error.message}`);
    for (const entry of data) {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      // Folder tidak punya id/metadata.
      if (entry.id === null) paths.push(...(await listObjects(path)));
      else paths.push(path);
    }
    if (data.length < PAGE) return paths;
  }
}

async function exists(path) {
  try {
    return (await stat(path)).size > 0;
  } catch {
    return false;
  }
}

async function mirrorStorage() {
  const root = join(dir, "storage");
  let copied = 0;
  const paths = await listObjects();
  for (const path of paths) {
    const target = join(root, path);
    if (await exists(target)) continue;
    const { data, error } = await db.storage.from(BUCKET).download(path);
    if (error) throw new Error(`download ${path}: ${error.message}`);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, Buffer.from(await data.arrayBuffer()), {
      mode: 0o600,
    });
    copied++;
  }
  return { total: paths.length, copied };
}

const stamp = new Date().toISOString().slice(0, 10);
const snapshot = {
  exported_at: new Date().toISOString(),
  users: await exportUsers(),
  tables: {},
};
for (const table of TABLES) snapshot.tables[table] = await exportTable(table);

const file = join(dir, `data-${stamp}.json.gz`);
await pipeline(
  Readable.from([JSON.stringify(snapshot)]),
  createGzip(),
  createWriteStream(file, { mode: 0o600 }),
);
const counts = Object.entries(snapshot.tables)
  .map(([t, rows]) => `${t}=${rows.length}`)
  .join(" ");
console.log(`data: ${file} users=${snapshot.users.length} ${counts}`);

const storage = await mirrorStorage();
console.log(`storage: ${storage.total} file, ${storage.copied} baru disalin`);
