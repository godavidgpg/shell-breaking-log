/**
 * Copies a built web game into public/games/<slug>/ so the site can serve it.
 * Usage: node scripts/sync-game.mjs <slug> <path to the game's dist folder>
 * Example: node scripts/sync-game.mjs buljang-defense ../buljang-defense/dist
 */
import fs from "node:fs";
import path from "node:path";

const [slug, from] = process.argv.slice(2);
if (!slug || !from) {
  console.error("usage: node scripts/sync-game.mjs <slug> <dist folder>");
  process.exit(1);
}
const src = path.resolve(from);
if (!fs.existsSync(path.join(src, "index.html"))) {
  console.error(`no index.html in ${src}. Build the game first.`);
  process.exit(1);
}
const dest = path.join(process.cwd(), "public", "games", slug);
fs.rmSync(dest, { recursive: true, force: true });
fs.cpSync(src, dest, { recursive: true });
const count = fs.readdirSync(dest, { recursive: true }).length;
console.log(`copied ${count} entries to public/games/${slug}`);
