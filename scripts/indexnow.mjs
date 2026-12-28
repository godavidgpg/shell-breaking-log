/**
 * Tells search engines which pages exist or changed, right after a deploy.
 *   IndexNow (Bing, Naver, Yandex and others): no account needed, the key file at /<key>.txt proves ownership.
 *   WebSub hub (Google runs it): told that /feed.xml has new items. The feed names the hub in its <atom:link rel="hub">.
 * Google has no API that requests indexing for ordinary pages; it reads the sitemap and the feed on its own schedule.
 *
 * Usage: node scripts/indexnow.mjs [site address] [--only /path ...] [--wait seconds]
 *   --only   submit just these paths (they must be in the sitemap); without it, every page in the sitemap
 *   --wait   keep checking the live sitemap for up to this many seconds until the --only paths appear
 *            (a new post is not in the sitemap until the deploy finishes)
 * .github/workflows/indexnow.yml runs this on every push that changes a post.
 */
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const values = [];
  for (let k = i + 1; k < args.length && !args[k].startsWith("--"); k++) values.push(args[k]);
  args.splice(i, values.length + 1);
  return values;
};
const only = flag("--only");
const wait = Number(flag("--wait")?.[0] ?? 0);
const site = (args[0] ?? "https://davids-tech-blog.vercel.app").replace(/\/$/, "");
const key = "b912de1bc3896aad851f740f10034226"; // same value as indexNowKey in lib/site.ts and the file name in public/

const sitemap = async () => {
  const xml = await (await fetch(`${site}/sitemap.xml`, { cache: "no-store" })).text();
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
};
const address = (path) => (path === "/" ? site : site + encodeURI(decodeURI(path)));

let pages = await sitemap();
if (pages.length === 0) throw new Error("the sitemap has no pages");
let urlList = pages;
if (only) {
  const wanted = [...new Set(only.map(address))];
  const deadline = Date.now() + wait * 1000;
  let missing = wanted.filter((u) => !pages.includes(u));
  while (missing.length && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 15_000));
    pages = await sitemap();
    missing = wanted.filter((u) => !pages.includes(u));
  }
  // A path that never shows up was deleted or is kept out of the sitemap on purpose.
  for (const u of missing) console.log("not in the sitemap, skipped:", u);
  urlList = wanted.filter((u) => pages.includes(u));
}

let failed = false;
if (urlList.length === 0) console.log("nothing to submit");
else {
  const body = JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList });
  for (const endpoint of ["https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow"]) {
    const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body });
    console.log(res.status, endpoint, `${urlList.length} pages`);
    if (res.status >= 400) failed = true;
  }

  const hub = await fetch("https://pubsubhubbub.appspot.com/", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ "hub.mode": "publish", "hub.url": `${site}/feed.xml` }),
  });
  console.log(hub.status, "https://pubsubhubbub.appspot.com/", "feed.xml");
  if (hub.status >= 400) failed = true;

  for (const u of urlList) console.log(" ", u);
}
process.exitCode = failed ? 1 : 0;
