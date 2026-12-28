/**
 * Turns what the browser tracker sends into rows. Everything here is pure, so it is tested without a database.
 * Nothing that identifies a person is kept: no IP address, no full user-agent, no cookie. The visitor id is
 * a random string the browser made up.
 */
export const EVENT_NAMES = ["pageview", "leave", "click_out", "tap"] as const;
export type EventName = (typeof EVENT_NAMES)[number];

export const MAX_BODY = 8 * 1024;
const MAX_EVENTS = 20;
const ID = /^[a-z0-9]{8,32}$/;

export type EventRow = {
  offset: number; // ms before the batch was sent, <= 0
  name: EventName;
  visitor: string;
  session: string;
  pv: string | null;
  path: string;
  title: string | null;
  referrer: string | null;
  ref_host: string | null;
  channel: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  lang: string | null;
  tz: string | null;
  sw: number | null;
  sh: number | null;
  props: Record<string, string | number | boolean> | null;
};

const text = (v: unknown, max: number): string | null => {
  if (typeof v !== "string") return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
  return s ? s.slice(0, max) : null;
};
const int = (v: unknown, min: number, max: number): number | null =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null;

/** "/posts/a/" and "/posts/a?x=1" are the same page. Returns null for anything that is not a site path. */
export function cleanPath(v: unknown): string | null {
  const s = text(v, 300);
  if (!s || !s.startsWith("/") || s.startsWith("//")) return null;
  const path = s.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  try {
    return decodeURI(path);
  } catch {
    return path;
  }
}

const SEARCH = /(^|\.)(google|naver|bing|daum|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./;
const SOCIAL = /(^|\.)(linkedin\.com|lnkd\.in|facebook\.com|fb\.com|instagram\.com|t\.co|twitter\.com|x\.com|threads\.net|threads\.com|youtube\.com|youtu\.be|reddit\.com|kakao\.com|kakaocorp\.com|band\.us|github\.com|news\.ycombinator\.com|velog\.io|tistory\.com)$/;

/** Where a visit came from. A referrer on this site itself is not a source. */
export function classifyReferrer(ref: unknown, selfHost: string, utmMedium?: string | null) {
  const none = { referrer: null, ref_host: null, channel: utmMedium === "email" ? "email" : "direct" };
  const s = text(ref, 500);
  if (!s) return none;
  let url: URL;
  try {
    url = new URL(s);
  } catch {
    return none;
  }
  if (!/^https?:$/.test(url.protocol)) return none;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === selfHost.replace(/^www\./, "").toLowerCase()) return none;
  const channel =
    utmMedium === "email" || /(^|\.)(follow\.it|mail\.google\.com|mail\.naver\.com)$/.test(host)
      ? "email"
      : SEARCH.test(host)
        ? "search"
        : SOCIAL.test(host)
          ? "social"
          : "referral";
  // The query string of a referrer can carry someone's search words or tokens, so only host and path are kept.
  return { referrer: (host + url.pathname).slice(0, 200), ref_host: host, channel };
}

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|monitor|uptime|curl|wget|python|axios|node-fetch|go-http|java\/|playwright|puppeteer|phantom|scrapy|facebookexternalhit|whatsapp|kakaotalk-scrap|yeti|vercel/i;
export const isBot = (ua: string) => !ua || BOT.test(ua);

/** Device class, browser and OS names only. The user-agent string itself is thrown away. */
export function parseUA(ua: string) {
  const device = /iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobi/i.test(ua)) ? "tablet" : /Mobi|iPhone|iPod|Android/i.test(ua) ? "mobile" : "desktop";
  const browser = /KAKAOTALK/i.test(ua)
    ? "KakaoTalk"
    : /NAVER\(inapp/i.test(ua)
      ? "Naver app"
      : /Instagram/i.test(ua)
        ? "Instagram"
        : /FBAN|FBAV/i.test(ua)
          ? "Facebook"
          : /LinkedInApp/i.test(ua)
            ? "LinkedIn"
            : /Edg(e|A|iOS)?\//.test(ua)
              ? "Edge"
              : /OPR\/|Opera/.test(ua)
                ? "Opera"
                : /SamsungBrowser/.test(ua)
                  ? "Samsung Internet"
                  : /Whale\//.test(ua)
                    ? "Whale"
                    : /Firefox\/|FxiOS/.test(ua)
                      ? "Firefox"
                      : /Chrome\/|CriOS/.test(ua)
                        ? "Chrome"
                        : /Safari\//.test(ua)
                          ? "Safari"
                          : "기타";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /iPhone|iPad|iPod/.test(ua)
      ? "iOS"
      : /Android/.test(ua)
        ? "Android"
        : /CrOS/.test(ua)
          ? "ChromeOS"
          : /Mac OS X|Macintosh/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : "기타";
  return { device, browser, os };
}

function cleanProps(v: unknown): EventRow["props"] {
  if (!v || typeof v !== "object" || Array.isArray(v)) return null;
  const out: Record<string, string | number | boolean> = {};
  for (const [k, raw] of Object.entries(v as Record<string, unknown>).slice(0, 8)) {
    if (!/^[a-z_]{1,20}$/.test(k)) continue;
    if (typeof raw === "number" && Number.isFinite(raw)) out[k] = Math.round(raw * 100) / 100;
    else if (typeof raw === "boolean") out[k] = raw;
    else {
      const s = text(raw, 200);
      if (s) out[k] = s;
    }
  }
  return Object.keys(out).length ? out : null;
}

/** Validates one batch from the tracker. Anything malformed is dropped: null for the batch, or the single event skipped. */
export function parseBatch(raw: unknown, selfHost: string): EventRow[] | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  if (typeof b.v !== "string" || !ID.test(b.v) || typeof b.s !== "string" || !ID.test(b.s) || !Array.isArray(b.e)) return null;
  const utm = (b.utm && typeof b.utm === "object" ? b.utm : {}) as Record<string, unknown>;
  const utm_medium = text(utm.medium, 60)?.toLowerCase() ?? null;
  const shared = {
    visitor: b.v,
    session: b.s,
    ...classifyReferrer(b.ref, selfHost, utm_medium),
    utm_source: text(utm.source, 60)?.toLowerCase() ?? null,
    utm_medium,
    utm_campaign: text(utm.campaign, 80) ?? null,
    lang: text(b.lang, 20),
    tz: text(b.tz, 40),
    sw: int(b.sw, 0, 20000),
    sh: int(b.sh, 0, 20000),
  };
  const rows: EventRow[] = [];
  for (const item of b.e.slice(0, MAX_EVENTS)) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    const name = EVENT_NAMES.find((n) => n === e.n);
    const path = cleanPath(e.p);
    if (!name || !path || path.startsWith("/admin") || path.startsWith("/api")) continue;
    rows.push({
      ...shared,
      offset: 0 - (int(e.o, 0, 60 * 60 * 1000) ?? 0),
      name,
      pv: typeof e.pv === "string" && ID.test(e.pv) ? e.pv : null,
      path,
      title: text(e.t, 160),
      props: cleanProps(e.d),
    });
  }
  return rows;
}

const COLUMNS = ["name", "visitor", "session", "pv", "path", "title", "referrer", "ref_host", "channel", "utm_source", "utm_medium", "utm_campaign", "lang", "tz", "sw", "sh"] as const;
export type Context = { country: string | null; region: string | null; city: string | null; device: string; browser: string; os: string };

/** One multi-row insert for a batch. */
export function insertStatement(rows: EventRow[], ctx: Context): { text: string; params: unknown[] } {
  const params: unknown[] = [];
  const p = (v: unknown) => `$${params.push(v)}`;
  const values = rows.map((r) => {
    const cols = COLUMNS.map((c) => `${p(r[c])}::${c === "sw" || c === "sh" ? "int" : "text"}`);
    return `(now() + ${p(r.offset)}::int * interval '1 millisecond', ${cols.join(", ")}, ${p(ctx.country)}::text, ${p(ctx.region)}::text, ${p(ctx.city)}::text, ${p(ctx.device)}::text, ${p(ctx.browser)}::text, ${p(ctx.os)}::text, ${p(r.props ? JSON.stringify(r.props) : null)}::text::jsonb)`;
  });
  return {
    text: `insert into pulse_events (ts, ${COLUMNS.join(", ")}, country, region, city, device, browser, os, props) values ${values.join(", ")}`,
    params,
  };
}
