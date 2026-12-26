/**
 * Saves a card post's slides as 1080×1350 PNGs (the Instagram 4:5 size) in exports/<slug>/.
 * Usage: node scripts/export-cards.mjs <slug> [site address, default http://localhost:3000]
 * The site must be running (npm run dev, or npm run build && npm start). Uses the installed Chrome.
 * Uploading the images is done by hand or through the official API; this script only makes files.
 * It also writes small copies (480×600 JPEG) to public/media/cards/<slug>/ for the fan on the home page.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const [slug, base = "http://localhost:3000"] = process.argv.slice(2);
const thumbs = path.join(process.cwd(), "public", "media", "cards", slug ?? "");
if (!slug) {
  console.error("usage: node scripts/export-cards.mjs <slug> [site address]");
  process.exit(1);
}
const out = path.join(process.cwd(), "exports", slug);
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1500 }, deviceScaleFactor: 1, colorScheme: "light" });
  const res = await page.goto(`${base}/posts/${encodeURIComponent(slug)}`, { waitUntil: "networkidle" });
  if (!res?.ok()) throw new Error(`could not open the post: ${res?.status()}`);
  await page.evaluate(async () => {
    document.documentElement.classList.add("export-cards");
    for (const img of document.querySelectorAll("[data-card] img")) img.loading = "eager";
    await Promise.all([...document.querySelectorAll("[data-card] img")].map((img) => img.decode().catch(() => {})));
    await document.fonts.ready;
  });
  const cards = page.locator("[data-card]");
  const n = await cards.count();
  if (n === 0) throw new Error("this post has no cards");
  for (let i = 0; i < n; i++) {
    const file = path.join(out, `${String(i + 1).padStart(2, "0")}.png`);
    await cards.nth(i).screenshot({ path: file });
    console.log(file);
  }
  // Slides are sized in cqw, so a narrower slide is the same picture, only smaller.
  fs.mkdirSync(thumbs, { recursive: true });
  await page.addStyleTag({ content: ".export-cards .deck{width:480px}.export-cards .card{width:480px;height:600px}" });
  for (let i = 0; i < n; i++) {
    await cards.nth(i).screenshot({ path: path.join(thumbs, `${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 88 });
  }
  console.log(`${n} small copies in ${thumbs}`);
} finally {
  await browser.close();
}
