import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";

const feature = "Stiker bintang ungu di sisi dalam dompet";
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

async function report(page: Page, kind: "lost" | "found", item: string) {
  await page.goto(`/report/${kind}`);
  if (kind === "found") {
    const picker = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: /Pilih dari Galeri/ }).click();
    await (await picker).setFiles({
      name: "dompet-sintetis.png",
      mimeType: "image/png",
      buffer: photo,
    });
    await expect(page.getByAltText("Preview foto barang")).toBeVisible();
    await page.locator("#private_verification_info").fill(feature);
  }

  await page.locator("#item_name").fill(item);
  await page.locator("#category").selectOption("wallet");
  await page.locator("#color").fill("Hitam");
  await page.locator("#description").fill("Dompet lipat hitam dengan stiker bintang ungu.");
  await page.locator("#unique_features").fill(feature);
  await page.locator("#location_name").fill("Perpustakaan Kampus Uji");
  await page.locator(`#${kind}_date`).fill(new Date().toISOString().slice(0, 10));
  await page.getByRole("button", { name: /Kirim Laporan/ }).click();
  await expect(page).toHaveURL(/\/reports\/[^?]+\?t=(lost|found)&created=1$/);
}

test("laporan yang cocok dapat diklaim, diverifikasi, dan disetujui", async ({ page, browser }) => {
  expect(process.env.NEXT_PUBLIC_SUPABASE_URL).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);

  const id = randomUUID().slice(0, 8);
  const item = `Dompet Uji ${id}`;
  const finder = await browser.newPage();
  try {
    await register(page, "Pemilik Uji", `pemilik-${id}@example.com`);
    await register(finder, "Penemu Uji", `penemu-${id}@example.com`);
    await report(page, "lost", item);
    await report(finder, "found", item);

    const link = page.getByRole("link", { name: "Lihat Kecocokan" }).first();
    await expect(async () => {
      await page.goto("/matches");
      await expect(link).toBeVisible({ timeout: 1_000 });
    }).toPass({ timeout: 20_000 });
    await link.click();
    await expect(page.getByRole("heading", { name: item }).first()).toBeVisible();

    const claimButton = page.getByRole("button", { name: "Ajukan Klaim", exact: true });
    await claimButton.click();
    await expect(claimButton).toHaveCount(2);
    await claimButton.last().click();
    await expect(page).toHaveURL(/\/claims\/[\w-]+$/);

    const answers = page.locator('textarea[name^="answer_"]');
    await expect(answers.first()).toBeVisible();
    for (const answer of await answers.all()) await answer.fill(feature);
    await page.getByRole("button", { name: "Kirim Jawaban Verifikasi" }).click();
    await expect(page.getByText("Under Verification", { exact: true })).toBeVisible();

    await finder.goto(page.url());
    await finder.getByRole("button", { name: "Setujui Klaim" }).click();
    await expect(finder.getByRole("link", { name: "Buka Chat" })).toBeVisible();
    await page.reload();
    await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  } finally {
    await finder.close();
  }
});
