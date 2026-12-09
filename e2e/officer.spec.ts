import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";

const feature = "Gantungan kunci kucing oranye di resleting";
const photo = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABgAAAAQCAIAAACDRijCAAAAHUlEQVR4nGMwU3WkCmIYNWg0jEbT0WgWUaUoEQAA40vqAURJ5E4AAAAASUVORK5CYII=",
  "base64",
);

async function register(page: Page, name: string, email: string) {
  await page.goto("/register");
  await page.getByLabel("Nama Lengkap").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(randomUUID());
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Buat Akun" }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

async function makeOfficer(email: string) {
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } },
  );
  const { data } = await admin.auth.admin.listUsers({ perPage: 1000 });
  const user = data.users.find((u) => u.email === email);
  expect(user, `akun ${email} harus ada`).toBeTruthy();
  const { error } = await admin
    .from("profiles")
    .update({ role: "officer" })
    .eq("id", user!.id);
  expect(error).toBeNull();
}

async function fillItem(page: Page, kind: "lost" | "found", item: string) {
  await page.locator("#item_name").fill(item);
  await page.locator("#category").selectOption("bag");
  await page.locator("#color").fill("Biru");
  await page
    .locator("#description")
    .fill("Tas ransel biru dengan gantungan kucing oranye.");
  await page.locator("#unique_features").fill(feature);
  await page.locator("#location_name").fill("Masjid Kampus Uji");
  await page
    .locator(`#${kind}_date`)
    .fill(new Date().toISOString().slice(0, 10));
}

async function confirmDialog(page: Page, label: string | RegExp) {
  await page.getByRole("button", { name: label }).last().click();
}

test("barang dititipkan ke pos, klaim diputuskan petugas, diambil dengan KTM", async ({
  page,
  browser,
}) => {
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toMatch(
    /^http:\/\/127\.0\.0\.1:\d+$/,
  );

  const id = randomUUID().slice(0, 8);
  const item = `Tas Uji Pos ${id}`;
  const finder = await browser.newPage();
  const officer = await browser.newPage();
  try {
    await register(page, "Pemilik Pos", `pemilik-pos-${id}@example.com`);
    await register(finder, "Penemu Pos", `penemu-pos-${id}@example.com`);
    const officerEmail = `petugas-${id}@example.com`;
    await register(officer, "Petugas Uji", officerEmail);
    await makeOfficer(officerEmail);

    // Mahasiswa melapor penemuan dan menitipkannya ke pos.
    await finder.goto("/report/found");
    const picker = finder.waitForEvent("filechooser");
    await finder.getByRole("button", { name: /Pilih dari Galeri/ }).click();
    await (
      await picker
    ).setFiles({ name: "tas.png", mimeType: "image/png", buffer: photo });
    await expect(finder.getByAltText("Preview foto barang")).toBeVisible();
    await finder.locator("#private_verification_info").fill(feature);
    await fillItem(finder, "found", item);
    await finder.locator('input[name="custody_choice"][value="post"]').check();
    await expect(finder.locator("#post_id")).toBeVisible();
    await finder.getByRole("button", { name: /Kirim Laporan/ }).click();
    await expect(finder).toHaveURL(/\/reports\/[^?]+\?t=found&created=1$/);
    await expect(
      finder.getByText("Menunggu diterima pos").first(),
    ).toBeVisible();
    const foundUrl = finder.url();

    // Petugas menerima barang di pos.
    await officer.goto("/petugas");
    const pendingRow = officer.locator("li", { hasText: item });
    await expect(pendingRow).toBeVisible();
    await pendingRow.getByRole("button", { name: "Terima Barang" }).click();
    await confirmDialog(officer, "Ya, sudah diterima");
    await expect(async () => {
      await officer.goto("/petugas");
      await expect(
        officer
          .locator("li", { hasText: item })
          .getByRole("button", { name: "Terima Barang" }),
      ).toHaveCount(0, { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });

    await finder.goto(foundUrl);
    await expect(finder.getByText("Disimpan di pos").first()).toBeVisible();
    await expect(
      finder.getByRole("button", { name: "Tutup Laporan" }),
    ).toHaveCount(0);

    // Pemilik melapor kehilangan lalu mengklaim.
    await page.goto("/report/lost");
    await fillItem(page, "lost", item);
    await page.getByRole("button", { name: /Kirim Laporan/ }).click();
    await expect(page).toHaveURL(/\/reports\/[^?]+\?t=lost&created=1$/);

    const link = page.getByRole("link", { name: "Lihat Kecocokan" }).first();
    await expect(async () => {
      await page.goto("/matches");
      await expect(link).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
    await link.click();
    await expect(page.getByText(/Barang ini disimpan di/)).toBeVisible();

    const claimButton = page.getByRole("button", {
      name: "Ajukan Klaim",
      exact: true,
    });
    await claimButton.click();
    await expect(claimButton).toHaveCount(2);
    await claimButton.last().click();
    await expect(page).toHaveURL(/\/claims\/[\w-]+$/);
    const claimUrl = page.url();

    const answers = page.locator('textarea[name^="answer_"]');
    await expect(answers.first()).toBeVisible();
    for (const answer of await answers.all()) await answer.fill(feature);
    await page
      .getByRole("button", { name: "Kirim Jawaban Verifikasi" })
      .click();
    await expect(
      page.getByText("Under Verification", { exact: true }),
    ).toBeVisible();

    // Penemu asli tidak lagi memutuskan; petugas yang menyetujui.
    await finder.goto(claimUrl);
    await expect(
      finder.getByRole("button", { name: "Setujui Klaim" }),
    ).toHaveCount(0);

    await officer.goto("/petugas");
    await officer
      .locator("li", { hasText: item })
      .getByRole("link")
      .first()
      .click();
    await expect(officer).toHaveURL(claimUrl);
    await expect(officer.getByText("Keputusan Petugas")).toBeVisible();
    await officer.getByRole("button", { name: "Setujui Klaim" }).click();
    await expect(officer.getByText("Serah Terima di Pos")).toBeVisible();
    await expect(officer.getByRole("link", { name: "Buka Chat" })).toHaveCount(
      0,
    );

    await page.reload();
    await expect(page.getByText("Ambil di Pos")).toBeVisible();

    // Serah terima: petugas mencatat nama & 4 digit terakhir identitas.
    await expect(officer.locator("#recipient_name")).toHaveValue("Pemilik Pos");
    await officer.locator("#id_number").fill("105841119124");
    await officer
      .getByRole("button", { name: "Konfirmasi Barang Diserahkan" })
      .click();
    await expect(officer.getByText("Barang Telah Kembali!")).toBeVisible();
    await expect(officer.getByText(/ID ••••9124/)).toBeVisible();

    await page.reload();
    await expect(page.getByText("Barang Telah Kembali!")).toBeVisible();
    await expect(page.getByText(/ID ••••9124/)).toHaveCount(0);
  } finally {
    await finder.close();
    await officer.close();
  }
});
