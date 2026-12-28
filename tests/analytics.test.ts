/**
 * node --test tests/   (Node runs the TypeScript directly)
 * The queries run against an in-memory Postgres (PGlite), so the SQL is the SQL production runs.
 */
import assert from "node:assert/strict";
import { before, test } from "node:test";

process.env.ANALYTICS_LOCAL_DB = "memory://";

const { classifyReferrer, cleanPath, insertStatement, isBot, parseBatch, parseUA } = await import("../lib/analytics/collect.ts");
const { query } = await import("../lib/analytics/db.ts");
const q = await import("../lib/analytics/queries.ts");

const HOST = "davids-tech-blog.vercel.app";
const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

test("paths are normalised and anything off-site is refused", () => {
  assert.equal(cleanPath("/posts/a/?x=1#top"), "/posts/a");
  assert.equal(cleanPath("/"), "/");
  assert.equal(cleanPath("/tags/%EA%B8%B0%ED%9A%8D"), "/tags/기획");
  assert.equal(cleanPath("//evil.example/x"), null);
  assert.equal(cleanPath("https://evil.example"), null);
  assert.equal(cleanPath(42), null);
});

test("referrers become a channel and lose their query string", () => {
  assert.deepEqual(classifyReferrer("https://www.google.com/search?q=secret+words", HOST), { referrer: "google.com/search", ref_host: "google.com", channel: "search" });
  assert.equal(classifyReferrer("https://search.naver.com/search.naver?query=x", HOST).channel, "search");
  assert.equal(classifyReferrer("https://www.linkedin.com/feed/", HOST).channel, "social");
  assert.equal(classifyReferrer("https://some.blog/post", HOST).channel, "referral");
  assert.equal(classifyReferrer(`https://${HOST}/posts/a`, HOST).channel, "direct");
  assert.equal(classifyReferrer("", HOST).channel, "direct");
  assert.equal(classifyReferrer("", HOST, "email").channel, "email");
  assert.equal(classifyReferrer("javascript:alert(1)", HOST).ref_host, null);
});

test("user agents reduce to device, browser and OS; bots are recognised", () => {
  assert.deepEqual(parseUA(CHROME), { device: "desktop", browser: "Chrome", os: "Windows" });
  assert.deepEqual(parseUA(IPHONE), { device: "mobile", browser: "Safari", os: "iOS" });
  assert.equal(parseUA("Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36 KAKAOTALK 11.0").browser, "KakaoTalk");
  assert.equal(parseUA("Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0").browser, "Edge");
  assert.equal(isBot("Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)"), true);
  assert.equal(isBot("Mozilla/5.0 (X11; Linux x86_64) HeadlessChrome/140.0"), true);
  assert.equal(isBot(""), true);
  assert.equal(isBot(CHROME), false);
});

test("a batch is validated field by field", () => {
  assert.equal(parseBatch(null, HOST), null);
  assert.equal(parseBatch({ v: "short", s: "abcdefgh12345678", e: [] }, HOST), null);
  assert.equal(parseBatch({ v: "abcdefgh12345678", s: "x'; drop table", e: [] }, HOST), null);
  const rows = parseBatch(
    {
      v: "abcdefgh12345678", s: "ssssssss12345678", ref: "https://www.google.com/search?q=x", utm: { source: "LinkedIn", medium: "Social", campaign: "launch" },
      lang: "ko-KR", tz: "Asia/Seoul", sw: 390.4, sh: 844,
      e: [
        { n: "pageview", pv: "pvpvpvpv01", p: "/posts/a/?utm_source=x", t: "제목\u0000 ", o: 500 },
        { n: "leave", pv: "pvpvpvpv01", p: "/posts/a", d: { sec: 12.345, depth: 80, "bad key": 1, nested: { a: 1 }, cards: 3 }, o: -5 },
        { n: "evil", p: "/posts/a" },
        { n: "pageview", p: "/admin/analytics" },
        { n: "pageview", p: "https://evil.example" },
        "not an object",
      ],
    },
    HOST,
  )!;
  assert.equal(rows.length, 2);
  assert.equal(rows[0].path, "/posts/a");
  assert.equal(rows[0].title, "제목");
  assert.equal(rows[0].offset, -500);
  assert.equal(rows[0].channel, "search");
  assert.equal(rows[0].utm_source, "linkedin");
  assert.equal(rows[0].sw, 390);
  assert.equal(rows[1].offset, 0);
  assert.deepEqual(rows[1].props, { sec: 12.35, depth: 80, cards: 3 });
  // More events than the limit are cut, not rejected.
  const many = parseBatch({ v: "abcdefgh12345678", s: "ssssssss12345678", e: Array.from({ length: 50 }, () => ({ n: "pageview", p: "/" })) }, HOST)!;
  assert.equal(many.length, 20);
});

// ---- queries over a small made-up history -------------------------------------------------
const now = new Date();
const ctxKR = { country: "KR", region: "11", city: "Seoul", ...parseUA(CHROME) };
const ctxUS = { country: "US", region: "CA", city: "San Jose", ...parseUA(IPHONE) };

async function send(ctx: typeof ctxKR, minutesAgo: number, batch: Record<string, unknown>) {
  const rows = parseBatch(batch, HOST)!;
  for (const r of rows) r.offset -= minutesAgo * 60_000;
  // The route clamps offsets to an hour; the test writes older history directly.
  const { text, params } = insertStatement(rows, ctx);
  await query(text, params);
}

before(async () => {
  // Visitor A (Korea, desktop, from Google): reads a post to the end, sees every card, follows. Came 9 days ago too.
  await send(ctxKR, 9 * 24 * 60, { v: "visitoraaaaaaaa1", s: "sessiona00000001", ref: "https://www.google.com/", e: [{ n: "pageview", pv: "pvaaaaaa01", p: "/", t: "홈" }] });
  await send(ctxKR, 60, {
    v: "visitoraaaaaaaa1", s: "sessiona00000002", ref: "https://www.google.com/search?q=x",
    e: [
      { n: "pageview", pv: "pvaaaaaa02", p: "/posts/shockwave", t: "ShockWave" },
      { n: "leave", pv: "pvaaaaaa02", p: "/posts/shockwave", d: { sec: 20, depth: 40, cards: 2, cards_total: 4 } },
      { n: "leave", pv: "pvaaaaaa02", p: "/posts/shockwave", d: { sec: 95, depth: 100, cards: 4, cards_total: 4 } },
      { n: "tap", pv: "pvaaaaaa02", p: "/posts/shockwave", d: { id: "follow_open" } },
      { n: "tap", pv: "pvaaaaaa02", p: "/posts/shockwave", d: { id: "follow_submit" } },
      { n: "pageview", pv: "pvaaaaaa03", p: "/about", t: "소개" },
      { n: "click_out", pv: "pvaaaaaa03", p: "/about", d: { href: "linkedin.com/in/x", label: "LinkedIn" } },
    ],
  });
  // Visitor B (US, phone, direct): opens the same post, reads a little, leaves. One page: a bounce.
  await send(ctxUS, 30, {
    v: "visitorbbbbbbbb1", s: "sessionb00000001",
    e: [
      { n: "pageview", pv: "pvbbbbbb01", p: "/posts/shockwave", t: "ShockWave" },
      { n: "leave", pv: "pvbbbbbb01", p: "/posts/shockwave", d: { sec: 5, depth: 30, cards: 1, cards_total: 4 } },
    ],
  });
  // Visitor C (Korea, from LinkedIn): on the site right now, searching.
  await send(ctxKR, 1, {
    v: "visitorcccccccc1", s: "sessionc00000001", ref: "https://www.linkedin.com/feed/", utm: { source: "linkedin" },
    e: [{ n: "pageview", pv: "pvcccccc01", p: "/search", t: "검색", d: { q: "shockwave" } }],
  });
});

const week = () => q.parseFilters({ range: "7d" }, now);

test("totals: views, visitors, sessions, bounces and time on page", async () => {
  const k = await q.kpis(week());
  assert.deepEqual(k, { views: 4, visitors: 3, sessions: 3, bounces: 2, seconds: 100 });
  // The visit nine days ago is outside 7 days and inside 30.
  assert.equal((await q.kpis(q.parseFilters({ range: "30d" }, now))).views, 5);
  assert.equal((await q.kpis(q.previous(week()))).views, 1);
});

test("filters narrow every number, and an empty value means 'none'", async () => {
  assert.equal((await q.kpis(q.parseFilters({ range: "7d", country: "US" }, now))).visitors, 1);
  assert.equal((await q.kpis(q.parseFilters({ range: "7d", source: "" }, now))).visitors, 1); // direct
  assert.equal((await q.kpis(q.parseFilters({ range: "7d", source: "google.com", device: "desktop" }, now))).views, 2);
  assert.equal((await q.kpis(q.parseFilters({ range: "7d", path: "/posts/shockwave'; drop table pulse_events; --" }, now))).views, 0);
  assert.equal((await q.totals()).events, 11);
});

test("the trend has one bucket per day with the gaps filled", async () => {
  const t = await q.trend(week());
  assert.equal(t.length, 7);
  assert.equal(t.reduce((a, p) => a + p.views, 0), 4);
  assert.equal(t.at(-1)!.visitors + t.at(-2)!.visitors >= 3, true);
  const hours = await q.trend(q.parseFilters({ range: "today" }, now));
  assert.equal(hours.length >= 1 && hours.length <= 24, true);
});

test("breakdowns by source, country and device", async () => {
  const src = await q.breakdown(week(), "source");
  assert.deepEqual(new Set(src.map((s) => s.key)), new Set(["google.com", "", "linkedin.com"]));
  assert.deepEqual((await q.breakdown(week(), "country")).map((s) => [s.key, s.visitors]), [["KR", 2], ["US", 1]]);
  assert.deepEqual((await q.breakdown(week(), "channel")).map((s) => s.key).sort(), ["direct", "search", "social"]);
});

test("pages carry reading depth, time and card completion from the largest report", async () => {
  const rows = await q.pages(week());
  const post = rows.find((r) => r.path === "/posts/shockwave")!;
  assert.equal(post.views, 2);
  assert.equal(post.visitors, 2);
  assert.equal(post.entries, 2);
  assert.equal(post.seconds, 50); // (95 + 5) / 2
  assert.equal(post.depth, 65); // (100 + 30) / 2
  assert.equal(post.half, 1);
  assert.equal(post.full, 1);
  assert.equal(post.deckViews, 2);
  assert.equal(post.deckDone, 1);
  assert.equal(post.cardsTotal, 4);
  assert.equal(rows.find((r) => r.path === "/about")!.entries, 0);
});

test("the funnel counts visitors, not views", async () => {
  assert.deepEqual((await q.funnel(week())).map((s) => s.n), [2, 1, 1, 1, 1]);
});

test("live shows who had an event in the last five minutes", async () => {
  assert.deepEqual(await q.live(), { visitors: 1, pages: [{ path: "/search", n: 1 }] });
});

test("visitors list and one visitor's history", async () => {
  const { rows, total } = await q.visitors(week());
  assert.equal(total, 3);
  assert.deepEqual(rows.map((r) => r.id), ["visitorcccccccc1", "visitorbbbbbbbb1", "visitoraaaaaaaa1"]);
  const a = rows[2];
  assert.equal(a.views, 2);
  assert.equal(a.source, "google.com");
  assert.equal(a.lastPath, "/about");
  assert.equal(a.firstEver < a.first, true); // seen before this range
  const history = await q.visitorEvents("visitoraaaaaaaa1");
  assert.equal(history.length, 8);
  assert.equal(history[0].path, "/");
  assert.deepEqual(history.at(-1)!.props, { href: "linkedin.com/in/x", label: "LinkedIn" });
});

test("events: counts, taps, outbound links, search words, latest first", async () => {
  assert.deepEqual((await q.eventCounts(week())).map((e) => [e.key, e.n]), [["pageview", 4], ["leave", 3], ["tap", 2], ["click_out", 1]]);
  assert.deepEqual((await q.tally(week(), "tap", "id")).map((t) => t.key).sort(), ["follow_open", "follow_submit"]);
  assert.deepEqual((await q.tally(week(), "click_out", "href")).map((t) => t.key), ["linkedin.com/in/x"]);
  assert.deepEqual((await q.tally(week(), "pageview", "q")).map((t) => t.key), ["shockwave"]);
  const latest = await q.recent(week(), 3);
  assert.equal(latest[0].path, "/search");
});

test("new and returning visitors, and weekly cohorts", async () => {
  const days = await q.newAndReturning(week());
  assert.equal(days.reduce((a, d) => a + d.fresh, 0), 2); // B and C are new
  assert.equal(days.reduce((a, d) => a + d.back, 0), 1); // A was here nine days ago
  const c = await q.cohorts(8, now);
  assert.equal(c.reduce((a, x) => a + x.size, 0), 3);
  assert.equal(c.some((x) => x.back.some((n) => n === 1)), true);
});

test("the heatmap is a 7 by 24 grid of views", async () => {
  const grid = await q.heatmap(week());
  assert.equal(grid.length, 7);
  assert.equal(grid.flat().reduce((a, n) => a + n, 0), 4);
});

// ───────────── The two routes, called the way the browser calls them ─────────────
process.env.SESSION_SECRET = "only-for-these-tests-0123456789";
const { POST: collect } = await import("../app/api/pulse/route.ts");
const { POST: forget } = await import("../app/api/admin/analytics/forget/route.ts");
const { createSession, SESSION_COOKIE } = await import("../lib/session.ts");

const ROUTE_VISITOR = "routetest0000001";
const stored = async (visitor = ROUTE_VISITOR) => (await query<{ n: number }>(`select count(*)::int as n from pulse_events where visitor = $1::text`, [visitor]))[0].n;
function beacon(headers: Record<string, string> = {}, visitor = ROUTE_VISITOR) {
  return new Request(`https://${HOST}/api/pulse`, {
    method: "POST",
    headers: { host: HOST, "user-agent": CHROME, "sec-fetch-site": "same-origin", "content-type": "text/plain", ...headers },
    body: JSON.stringify({ v: visitor, s: "routetest0000002", ref: "", utm: {}, e: [{ n: "pageview", pv: "routetest1", p: "/about", t: "About", o: 0 }] }),
  });
}

test("the collector stores a reader's page view and always answers 204", async () => {
  const res = await collect(beacon());
  assert.equal(res.status, 204);
  assert.equal(await stored(), 1);
});

test("the owner, robots and other sites are answered 204 but never stored", async () => {
  const before = await stored();
  const owner = await collect(beacon({ cookie: `${SESSION_COOKIE}=${createSession()}` }));
  const robot = await collect(beacon({ "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" }));
  const headless = await collect(beacon({ "user-agent": CHROME.replace("Chrome/", "HeadlessChrome/") }));
  const elsewhere = await collect(beacon({ "sec-fetch-site": "cross-site" }));
  const foreignOrigin = await collect(beacon({ "sec-fetch-site": "", origin: "https://evil.example" }));
  for (const res of [owner, robot, headless, elsewhere, foreignOrigin]) assert.equal(res.status, 204);
  assert.equal(await stored(), before);
  // An expired or forged admin cookie does not hide a real reader.
  await collect(beacon({ cookie: `${SESSION_COOKIE}=1.deadbeef` }));
  assert.equal(await stored(), before + 1);
});

test("an oversized or malformed body is dropped quietly", async () => {
  const before = await stored();
  const big = new Request(`https://${HOST}/api/pulse`, { method: "POST", headers: { host: HOST, "user-agent": CHROME, "sec-fetch-site": "same-origin" }, body: "x".repeat(9000) });
  const junk = new Request(`https://${HOST}/api/pulse`, { method: "POST", headers: { host: HOST, "user-agent": CHROME, "sec-fetch-site": "same-origin" }, body: "{not json" });
  assert.equal((await collect(big)).status, 204);
  assert.equal((await collect(junk)).status, 204);
  assert.equal(await stored(), before);
});

test("forgetting a visitor needs the admin session and removes only that visitor", async () => {
  await collect(beacon({}, "routetest0000009"));
  const form = (visitor: string, headers: Record<string, string> = {}) => {
    const body = new URLSearchParams({ visitor });
    return new Request(`https://${HOST}/api/admin/analytics/forget`, { method: "POST", headers: { host: HOST, "content-type": "application/x-www-form-urlencoded", ...headers }, body });
  };
  const cookie = `${SESSION_COOKIE}=${createSession()}`;
  assert.equal((await forget(form(ROUTE_VISITOR))).status, 401);
  assert.equal((await forget(form(ROUTE_VISITOR, { cookie, origin: "https://evil.example" }))).status, 403);
  assert.ok((await stored()) > 0);

  const res = await forget(form(ROUTE_VISITOR, { cookie, origin: `https://${HOST}` }));
  assert.equal(res.status, 303);
  assert.equal(await stored(), 0);
  assert.equal(await stored("routetest0000009"), 1);
  await forget(form("routetest0000009", { cookie }));
  assert.equal(await stored("routetest0000009"), 0);
});
