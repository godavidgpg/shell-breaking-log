/**
 * Fills the LOCAL analytics database with made-up visits, to work on the dashboard without real data.
 * Usage: ANALYTICS_LOCAL_DB=.data/pulse node scripts/seed-analytics.ts   (stop the dev server first)
 * It refuses to run against the real database.
 */
import { insertStatement, parseBatch, parseUA } from "../lib/analytics/collect.ts";
import { dbMode, query } from "../lib/analytics/db.ts";

if (dbMode() !== "local") {
  console.error("Set ANALYTICS_LOCAL_DB to a folder. This script never writes to the real database.");
  process.exit(1);
}

// A small deterministic generator, so the same seed gives the same history.
let seed = 20261228;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
const pick = <T,>(items: [T, number][]): T => {
  let r = rnd() * items.reduce((a, [, w]) => a + w, 0);
  for (const [v, w] of items) if ((r -= w) < 0) return v;
  return items[0][0];
};
const id = (n: number) => Array.from({ length: n }, () => Math.floor(rnd() * 36).toString(36)).join("");

const HOST = "davids-tech-blog.vercel.app";
const UA = {
  win: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
  galaxy: "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36",
  kakao: "Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36 KAKAOTALK 11.2.0",
  edge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
};
const PAGES: [{ p: string; t: string; cards: number }, number][] = [
  [{ p: "/", t: "David's Tech Blog", cards: 0 }, 5],
  [{ p: "/posts/shockwave-exposure-alerts", t: "SNS 발언이 내 포트폴리오에 닿는 정도를 알려 주는 ShockWave를 만든 과정", cards: 11 }, 6],
  [{ p: "/posts/gyeolgwa24-hackathon", t: "고용24 AI 해커톤 우수상 후기", cards: 10 }, 5],
  [{ p: "/posts/buljang-defense-making", t: "불장 디펜스를 만든 과정", cards: 9 }, 3],
  [{ p: "/play/buljang-defense", t: "불장 디펜스", cards: 0 }, 3],
  [{ p: "/about", t: "David Go(고평강) 소개", cards: 0 }, 2],
  [{ p: "/play", t: "플레이", cards: 0 }, 1],
];
const SOURCES: [{ ref: string; utm?: Record<string, string> }, number][] = [
  [{ ref: "" }, 5],
  [{ ref: "https://www.google.com/" }, 4],
  [{ ref: "https://search.naver.com/search.naver" }, 3],
  [{ ref: "https://www.linkedin.com/feed/", utm: { source: "linkedin", medium: "social" } }, 4],
  [{ ref: "https://github.com/godavidgpg" }, 1],
  [{ ref: "https://blog.naver.com/some-post" }, 1],
  [{ ref: "", utm: { source: "follow.it", medium: "email" } }, 1],
];
const PLACES: [{ country: string; region: string; city: string }, number][] = [
  [{ country: "KR", region: "11", city: "Seoul" }, 8],
  [{ country: "KR", region: "47", city: "Pohang" }, 4],
  [{ country: "KR", region: "26", city: "Busan" }, 2],
  [{ country: "US", region: "CA", city: "San Jose" }, 2],
  [{ country: "JP", region: "13", city: "Tokyo" }, 1],
  [{ country: "SG", region: "", city: "Singapore" }, 1],
];
const DEVICES: [keyof typeof UA, number][] = [["win", 5], ["mac", 2], ["iphone", 4], ["galaxy", 3], ["kakao", 1], ["edge", 1]];

type Person = { v: string; ua: keyof typeof UA; place: (typeof PLACES)[number][0] };
const regulars: Person[] = Array.from({ length: 14 }, () => ({ v: id(16), ua: pick(DEVICES), place: pick(PLACES) }));

await query("delete from pulse_events");
let total = 0;
for (let day = 44; day >= 0; day--) {
  const visits = Math.round((6 + (44 - day) * 0.55) * (0.7 + rnd() * 0.7));
  for (let i = 0; i < visits; i++) {
    const person = rnd() < 0.28 ? regulars[Math.floor(rnd() * regulars.length)] : { v: id(16), ua: pick(DEVICES), place: pick(PLACES) };
    const src = pick(SOURCES);
    // Evenings and lunch are busier; "today" only has the hours that have passed.
    const hour = pick([[9, 2], [10, 2], [12, 4], [13, 3], [15, 2], [18, 2], [20, 4], [21, 5], [22, 4], [23, 2], [1, 1]] as [number, number][]);
    let minutesAgo = day * 1440 + ((new Date().getUTCHours() + 9) % 24 - hour) * 60 + Math.floor(rnd() * 50);
    if (minutesAgo < 45) minutesAgo = 45 + Math.floor(rnd() * 240);
    const events: Record<string, unknown>[] = [];
    const count = pick([[1, 5], [2, 3], [3, 2], [5, 1]] as [number, number][]);
    let clock = 0;
    for (let n = 0; n < count; n++) {
      const page = pick(PAGES);
      const pv = id(10);
      const depth = Math.min(100, Math.round(25 + rnd() * 90));
      const sec = Math.round(8 + rnd() * rnd() * 400);
      events.push({ n: "pageview", pv, p: page.p, t: page.t, o: clock });
      const d: Record<string, number> = { sec, depth };
      if (page.cards) Object.assign(d, { cards: Math.max(1, Math.min(page.cards, Math.round(rnd() * 1.4 * page.cards))), cards_total: page.cards });
      events.push({ n: "leave", pv, p: page.p, d, o: clock - sec * 1000 });
      if (page.p.startsWith("/posts/") && depth > 85 && rnd() < 0.25) {
        events.push({ n: "tap", pv, p: page.p, d: { id: "follow_open" }, o: clock - sec * 1000 });
        if (rnd() < 0.45) events.push({ n: "tap", pv, p: page.p, d: { id: "follow_submit" }, o: clock - sec * 1000 });
      }
      if (page.p === "/about" && rnd() < 0.4) events.push({ n: "click_out", pv, p: page.p, d: { href: "linkedin.com/in/david-gopyunggang", label: "LinkedIn" }, o: clock - sec * 1000 });
      if (rnd() < 0.04) events.push({ n: "pageview", pv: id(10), p: "/search", t: "검색", d: { q: pick([["shockwave", 2], ["해커톤", 2], ["게임", 1]] as [string, number][]) }, o: clock - sec * 1000 });
      clock -= (sec + 5) * 1000;
    }
    // Events are written a little after "now" in session order, then the whole session is moved into the past.
    const session = id(16);
    const rows = parseBatch({ v: person.v, s: session, ref: src.ref, utm: src.utm, lang: person.place.country === "KR" ? "ko-KR" : "en-US", tz: "Asia/Seoul", sw: 390, sh: 844, e: events.map((e) => ({ ...e, o: 0 })) }, HOST)!;
    rows.forEach((r, k) => (r.offset = 0 - (events[k].o as number)));
    const { text, params } = insertStatement(rows, { ...person.place, region: person.place.region || null, ...parseUA(UA[person.ua]) });
    await query(text, params);
    await query("update pulse_events set ts = ts - $1::int * interval '1 minute' where session = $2", [minutesAgo, session]);
    total += rows.length;
  }
}
console.log(`${total} made-up events over 45 days`);
process.exit(0);
