/**
 * Tells the IndexNow search engines (Bing, Naver, Yandex and others) which pages exist or changed.
 * No account is needed: the key file served at /<key>.txt proves the submitter owns the site.
 * Usage: node scripts/indexnow.mjs [site address]   (run after a deploy that added or changed pages)
 * Google does not take IndexNow; it reads the sitemap registered in Search Console.
 */
const site = (process.argv[2] ?? "https://davids-tech-blog.vercel.app").replace(/\/$/, "");
const key = "b912de1bc3896aad851f740f10034226"; // same value as indexNowKey in lib/site.ts and the file name in public/

const xml = await (await fetch(`${site}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urlList.length === 0) throw new Error("the sitemap has no pages");

const body = JSON.stringify({ host: new URL(site).host, key, keyLocation: `${site}/${key}.txt`, urlList });
for (const endpoint of ["https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow"]) {
  const res = await fetch(endpoint, { method: "POST", headers: { "content-type": "application/json; charset=utf-8" }, body });
  console.log(res.status, endpoint, `${urlList.length} pages`);
}
