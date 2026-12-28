// Plain Request/Response and relative paths with the extension, so the tests can load this file without the bundler.
import { insertStatement, isBot, MAX_BODY, parseBatch, parseUA } from "../../../lib/analytics/collect.ts";
import { dbMode, query } from "../../../lib/analytics/db.ts";
import { cookieValue, SESSION_COOKIE, verifySession } from "../../../lib/session.ts";

/**
 * Receives the tracker's batches (components/Pulse.tsx). It answers 204 whatever happens, so nothing
 * about the store or the checks leaks to a caller, and a failure here never touches the reader's page.
 * The IP address is used only for the in-memory rate limit below and is never stored.
 */
const done = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

// Best effort per server instance: enough to stop one page or script from flooding the free database.
const PER_MINUTE = 40;
const hits = new Map<string, { n: number; until: number }>();
function limited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.until < now) return hits.set(ip, { n: 1, until: now + 60_000 }), false;
  return ++h.n > PER_MINUTE;
}

// A day's ceiling for the whole site, re-counted at most once a minute.
const DAILY_CAP = 30_000;
let today = { n: 0, at: 0 };
async function overCap(): Promise<boolean> {
  if (Date.now() - today.at > 60_000) {
    const [{ n }] = await query<{ n: number }>(`select count(*)::int as n from pulse_events where ts > now() - interval '1 day'`);
    today = { n, at: Date.now() };
  }
  return today.n >= DAILY_CAP;
}

const geo = (v: string | null) => {
  if (!v) return null;
  try {
    return decodeURIComponent(v).slice(0, 80);
  } catch {
    return v.slice(0, 80);
  }
};

export async function POST(request: Request) {
  try {
    if (dbMode() === "none") return done();
    // Only this site's own pages may report.
    const site = request.headers.get("sec-fetch-site");
    const origin = request.headers.get("origin");
    const host = request.headers.get("host") ?? "";
    if (site ? site !== "same-origin" : !origin || new URL(origin).host !== host) return done();
    const ua = request.headers.get("user-agent") ?? "";
    if (isBot(ua)) return done();
    // The owner's own visits are not visits.
    if (verifySession(cookieValue(request, SESSION_COOKIE))) return done();
    const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "?";
    if (limited(ip)) return done();

    const body = await request.text();
    if (body.length > MAX_BODY) return done();
    const rows = parseBatch(JSON.parse(body), host.split(":")[0]);
    if (!rows?.length || (await overCap())) return done();
    const { text, params } = insertStatement(rows, {
      country: geo(request.headers.get("x-vercel-ip-country")),
      region: geo(request.headers.get("x-vercel-ip-country-region")),
      city: geo(request.headers.get("x-vercel-ip-city")),
      ...parseUA(ua),
    });
    await query(text, params);
    today.n += rows.length;
  } catch {
    // Malformed JSON, a database hiccup: the reader must never notice.
  }
  return done();
}
