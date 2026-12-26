/**
 * Draws the game's own hero sprites onto a transparent strip for the home page parade.
 * Top row = one walking frame, bottom row = the other. Each cell is 28×28 real pixels.
 * Usage: node scripts/make-hero-strip.mjs [game dev server, default http://localhost:3000]
 * The game's dev server (npm run dev in buljang-defense) must be running: the sprites are drawn by its own code.
 */
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:3000";
// One or two recognisable objects from each sector. Keep in step with HEROES in components/Parade.tsx.
const ids = ["chip1", "chip2", "batt1", "batt5", "bio5", "bio6", "game1", "game3", "fin1", "fin5", "def2", "def5", "plat1", "plat3", "food2", "food5", "auto1", "auto3", "ent1", "ent3"];

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  await page.goto(`${base}/sheet.html`, { waitUntil: "load" });
  const dataUrl = await page.evaluate(async (ids) => {
    const { buildAtlas, put } = await import("/src/sprites.ts");
    const atlas = await buildAtlas(100, 60, 40);
    const CELL = 28;
    const c = document.createElement("canvas");
    c.width = ids.length * CELL;
    c.height = CELL * 2;
    const x = c.getContext("2d");
    ids.forEach((id, i) => {
      const s = atlas.unit[id];
      if (!s) throw new Error(`no sprite: ${id}`);
      put(x, s, i * CELL + CELL / 2, CELL - 2, { img: s.happy, step: 0 });
      put(x, s, i * CELL + CELL / 2, CELL * 2 - 2, { img: s.happy, step: 1, bob: -1 });
    });
    return c.toDataURL("image/png");
  }, ids);
  const out = path.join(process.cwd(), "public", "media", "heroes.png");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(dataUrl.split(",")[1], "base64"));
  console.log(`${out} (${ids.length} heroes)`);
} finally {
  await browser.close();
}
