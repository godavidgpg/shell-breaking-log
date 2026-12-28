/**
 * Every number on the dashboard comes from here. Days and hours are Korean time. Counts are cast to int
 * and averages to float8 in SQL so both drivers hand back plain numbers.
 */
import { query, type Row } from "./db.ts";

const TZ = "Asia/Seoul";
const KST = 9 * 60 * 60 * 1000;

export const RANGES = [
  { id: "today", label: "오늘", days: 1 },
  { id: "7d", label: "7일", days: 7 },
  { id: "30d", label: "30일", days: 30 },
  { id: "90d", label: "90일", days: 90 },
  { id: "365d", label: "1년", days: 365 },
] as const;

/** Columns a visitor of the dashboard may narrow by. The keys are the query-string names. */
export const DIMENSIONS = {
  path: "path",
  source: "ref_host",
  channel: "channel",
  utm: "utm_source",
  country: "country",
  city: "city",
  device: "device",
  browser: "browser",
  os: "os",
} as const;
export type Dimension = keyof typeof DIMENSIONS;

export type Filters = { range: string; days: number; from: Date; to: Date; by: Partial<Record<Dimension, string>> };

/** The start of the Korean day `daysAgo` days before `now`, as an instant. */
export const kstDayStart = (now: Date, daysAgo: number) => new Date(Math.floor((now.getTime() + KST) / 86_400_000) * 86_400_000 - KST - daysAgo * 86_400_000);

export function parseFilters(sp: Record<string, string | string[] | undefined>, now = new Date()): Filters {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
  const preset = RANGES.find((r) => r.id === one("range")) ?? RANGES[2];
  const by: Filters["by"] = {};
  for (const k of Object.keys(DIMENSIONS) as Dimension[]) {
    const v = one(k);
    if (v !== undefined && v.length <= 300) by[k] = v;
  }
  return { range: preset.id, days: preset.days, from: kstDayStart(now, preset.days - 1), to: now, by };
}

/** The same length of time immediately before, for "compared with the period before". */
export const previous = (f: Filters): Filters => ({ ...f, from: new Date(f.from.getTime() - f.days * 86_400_000), to: f.from });

/** WHERE clause for a filter set. `a` is a table alias ("e."). An empty filter value means "no value" (direct visits, unknown country). */
function where(f: Filters, a = "") {
  const params: unknown[] = [f.from.toISOString(), f.to.toISOString()];
  let sql = `${a}ts >= $1::timestamptz and ${a}ts < $2::timestamptz`;
  for (const [k, v] of Object.entries(f.by) as [Dimension, string][]) {
    if (v === "") sql += ` and ${a}${DIMENSIONS[k]} is null`;
    else sql += ` and ${a}${DIMENSIONS[k]} = $${params.push(v)}::text`;
  }
  return { sql, params };
}

const num = (v: unknown) => Number(v ?? 0);
const str = (v: unknown) => (v == null ? "" : String(v));

/** Per-pageview reading, taken from the largest "leave" report of that pageview. */
const READING = (w: string) =>
  `select pv, max((props->>'sec')::int) sec, max((props->>'depth')::int) depth, max((props->>'cards')::int) cards, max((props->>'cards_total')::int) cards_total
   from pulse_events where ${w} and name = 'leave' and pv is not null group by pv`;

export type Kpis = { views: number; visitors: number; sessions: number; bounces: number; seconds: number };
export async function kpis(f: Filters): Promise<Kpis> {
  const w = where(f);
  const [r] = await query(
    `with pv as (select session, visitor, count(*) c from pulse_events where ${w.sql} and name = 'pageview' group by 1, 2),
          rd as (${READING(w.sql)})
     select (select coalesce(sum(c), 0)::int from pv) views,
            (select count(distinct visitor)::int from pv) visitors,
            (select count(*)::int from pv) sessions,
            (select count(*) filter (where c = 1)::int from pv) bounces,
            (select coalesce(sum(sec), 0)::int from rd) seconds`,
    w.params,
  );
  return { views: num(r.views), visitors: num(r.visitors), sessions: num(r.sessions), bounces: num(r.bounces), seconds: num(r.seconds) };
}

export type TrendPoint = { key: string; label: string; views: number; visitors: number };
/** Visitors and views per day, or per hour when the range is a single day. Empty buckets are filled in. */
export async function trend(f: Filters): Promise<TrendPoint[]> {
  const hourly = f.days <= 1;
  const fmt = hourly ? "YYYY-MM-DD HH24" : "YYYY-MM-DD";
  const w = where(f);
  const rows = await query(
    `select to_char(ts at time zone '${TZ}', '${fmt}') k, count(*)::int views, count(distinct visitor)::int visitors
     from pulse_events where ${w.sql} and name = 'pageview' group by 1`,
    w.params,
  );
  const got = new Map(rows.map((r) => [str(r.k), r]));
  const out: TrendPoint[] = [];
  const step = hourly ? 3_600_000 : 86_400_000;
  for (let t = f.from.getTime(); t < f.to.getTime(); t += step) {
    const d = new Date(t + KST).toISOString();
    const key = hourly ? `${d.slice(0, 10)} ${d.slice(11, 13)}` : d.slice(0, 10);
    const r = got.get(key);
    out.push({ key, label: hourly ? `${Number(d.slice(11, 13))}시` : `${Number(d.slice(5, 7))}.${Number(d.slice(8, 10))}`, views: num(r?.views), visitors: num(r?.visitors) });
  }
  return out;
}

export type Slice = { key: string; views: number; visitors: number };
/** Views and visitors grouped by one column. */
export async function breakdown(f: Filters, dim: Dimension, limit = 12): Promise<Slice[]> {
  const w = where(f);
  const rows = await query(
    `select coalesce(${DIMENSIONS[dim]}, '') k, count(*)::int views, count(distinct visitor)::int visitors
     from pulse_events where ${w.sql} and name = 'pageview' group by 1 order by visitors desc, views desc, k limit ${Math.floor(limit)}`,
    w.params,
  );
  return rows.map((r) => ({ key: str(r.k), views: num(r.views), visitors: num(r.visitors) }));
}

export type PageRow = {
  path: string; title: string; views: number; visitors: number; entries: number; seconds: number; depth: number;
  half: number; full: number; measured: number; deckViews: number; deckDone: number; cardsAvg: number; cardsTotal: number;
};
export async function pages(f: Filters, limit = 100): Promise<PageRow[]> {
  const w = where(f);
  const we = where(f, "e.");
  const [rows, entries] = await Promise.all([
    query(
      `with rd as (${READING(w.sql)})
       select e.path, max(e.title) title, count(*)::int views, count(distinct e.visitor)::int visitors,
              coalesce(avg(rd.sec), 0)::float8 sec, coalesce(avg(rd.depth), 0)::float8 depth,
              count(rd.pv)::int measured,
              count(*) filter (where rd.depth >= 50)::int half, count(*) filter (where rd.depth >= 90)::int full_read,
              count(*) filter (where rd.cards_total > 0)::int deck_views,
              count(*) filter (where rd.cards_total > 0 and rd.cards >= rd.cards_total)::int deck_done,
              coalesce(avg(rd.cards) filter (where rd.cards_total > 0), 0)::float8 cards_avg,
              coalesce(max(rd.cards_total), 0)::int cards_total
       from pulse_events e left join rd on rd.pv = e.pv
       where ${we.sql} and e.name = 'pageview' group by e.path order by views desc, e.path limit ${Math.floor(limit)}`,
      w.params,
    ),
    query(
      `select path, count(*)::int n from (
         select distinct on (session) session, path from pulse_events where ${w.sql} and name = 'pageview' order by session, ts, id
       ) x group by 1`,
      w.params,
    ),
  ]);
  const first = new Map(entries.map((r) => [str(r.path), num(r.n)]));
  return rows.map((r) => ({
    path: str(r.path), title: str(r.title), views: num(r.views), visitors: num(r.visitors), entries: first.get(str(r.path)) ?? 0,
    seconds: num(r.sec), depth: num(r.depth), measured: num(r.measured), half: num(r.half), full: num(r.full_read),
    deckViews: num(r.deck_views), deckDone: num(r.deck_done), cardsAvg: num(r.cards_avg), cardsTotal: num(r.cards_total),
  }));
}

/** Views by weekday (0 = Sunday) and hour, Korean time. */
export async function heatmap(f: Filters): Promise<number[][]> {
  const w = where(f);
  const rows = await query(
    `select extract(dow from ts at time zone '${TZ}')::int d, extract(hour from ts at time zone '${TZ}')::int h, count(*)::int n
     from pulse_events where ${w.sql} and name = 'pageview' group by 1, 2`,
    w.params,
  );
  const grid = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const r of rows) grid[num(r.d)][num(r.h)] = num(r.n);
  return grid;
}

export type Live = { visitors: number; pages: { path: string; n: number }[] };
/** Who is on the site now: anyone with an event in the last five minutes, at the last page they opened. */
export async function live(): Promise<Live> {
  const rows = await query(
    `select path, count(*)::int n from (
       select distinct on (visitor) visitor, path from pulse_events where ts > now() - interval '5 minutes' order by visitor, ts desc, id desc
     ) x group by 1 order by n desc, path`,
  );
  return { visitors: rows.reduce((a, r) => a + num(r.n), 0), pages: rows.map((r) => ({ path: str(r.path), n: num(r.n) })) };
}

export type Funnel = { label: string; n: number }[];
/** How far readers of posts go: opened, read half, read to the end, opened the follow form, sent it. */
export async function funnel(f: Filters): Promise<Funnel> {
  const w = where(f);
  const [r] = await query(
    `with rd as (select visitor, max((props->>'depth')::int) depth from pulse_events where ${w.sql} and name = 'leave' and path like '/posts/%' group by 1)
     select (select count(distinct visitor)::int from pulse_events where ${w.sql} and name = 'pageview' and path like '/posts/%') s1,
            (select count(*)::int from rd where depth >= 50) s2,
            (select count(*)::int from rd where depth >= 90) s3,
            (select count(distinct visitor)::int from pulse_events where ${w.sql} and name = 'tap' and props->>'id' = 'follow_open') s4,
            (select count(distinct visitor)::int from pulse_events where ${w.sql} and name = 'tap' and props->>'id' = 'follow_submit') s5`,
    w.params,
  );
  return [
    { label: "글을 연 방문자", n: num(r.s1) },
    { label: "절반 넘게 읽음", n: num(r.s2) },
    { label: "끝까지 읽음", n: num(r.s3) },
    { label: "팔로우 단추 누름", n: num(r.s4) },
    { label: "이메일 보냄", n: num(r.s5) },
  ];
}

export type VisitorRow = {
  id: string; first: string; last: string; firstEver: string; sessions: number; views: number;
  country: string; city: string; device: string; browser: string; os: string; channel: string; source: string; lastPath: string;
};
const STAMP = (col: string) => `to_char(${col} at time zone '${TZ}', 'YYYY-MM-DD HH24:MI')`;
export async function visitors(f: Filters, page = 0, size = 50): Promise<{ rows: VisitorRow[]; total: number }> {
  const w = where(f);
  const [rows, [count]] = await Promise.all([
    query(
      `select v.visitor, ${STAMP("v.first")} first, ${STAMP("v.last")} last, ${STAMP("a.first_ever")} first_ever, v.sessions, v.views,
              v.country, v.city, v.device, v.browser, v.os, v.channel, v.source, v.last_path
       from (
         select visitor, min(ts) first, max(ts) last, count(distinct session)::int sessions,
                count(*) filter (where name = 'pageview')::int views,
                max(country) country, max(city) city, max(device) device, max(browser) browser, max(os) os,
                (array_agg(channel order by ts, id))[1] channel, (array_agg(ref_host order by ts, id))[1] source,
                (array_agg(path order by ts desc, id desc))[1] last_path
         from pulse_events where ${w.sql} group by visitor
       ) v join (select visitor, min(ts) first_ever from pulse_events group by visitor) a on a.visitor = v.visitor
       order by v.last desc limit ${Math.floor(size)} offset ${Math.floor(page) * Math.floor(size)}`,
      w.params,
    ),
    query(`select count(distinct visitor)::int n from pulse_events where ${w.sql}`, w.params),
  ]);
  return {
    total: num(count.n),
    rows: rows.map((r) => ({
      id: str(r.visitor), first: str(r.first), last: str(r.last), firstEver: str(r.first_ever), sessions: num(r.sessions), views: num(r.views),
      country: str(r.country), city: str(r.city), device: str(r.device), browser: str(r.browser), os: str(r.os),
      channel: str(r.channel), source: str(r.source), lastPath: str(r.last_path),
    })),
  };
}

export type Happening = {
  at: string; name: string; session: string; pv: string; path: string; title: string; visitor: string;
  source: string; channel: string; country: string; city: string; device: string; browser: string; os: string;
  props: Record<string, string | number | boolean>;
};
const happening = (r: Row): Happening => ({
  at: str(r.at), name: str(r.name), session: str(r.session), pv: str(r.pv), path: str(r.path), title: str(r.title), visitor: str(r.visitor),
  source: str(r.ref_host), channel: str(r.channel), country: str(r.country), city: str(r.city), device: str(r.device), browser: str(r.browser), os: str(r.os),
  props: r.props ? (JSON.parse(str(r.props)) as Happening["props"]) : {},
});
const HAPPENING = `to_char(ts at time zone '${TZ}', 'YYYY-MM-DD HH24:MI:SS') at, name, session, pv, path, title, visitor, ref_host, channel, country, city, device, browser, os, props::text props`;

/** Everything one visitor did, oldest first. */
export async function visitorEvents(id: string): Promise<Happening[]> {
  return (await query(`select ${HAPPENING} from pulse_events where visitor = $1::text order by ts, id limit 1000`, [id])).map(happening);
}

/** The latest events of any kind, newest first. */
export async function recent(f: Filters, limit = 80): Promise<Happening[]> {
  const w = where(f);
  return (await query(`select ${HAPPENING} from pulse_events where ${w.sql} order by ts desc, id desc limit ${Math.floor(limit)}`, w.params)).map(happening);
}

export type Tally = { key: string; n: number; visitors: number };
/** Counts of one event, grouped by one of its properties (tap ids, outbound links, search words). */
export async function tally(f: Filters, name: string, prop: string, extra = ""): Promise<Tally[]> {
  const w = where(f);
  const rows = await query(
    `select props->>'${prop.replace(/[^a-z_]/g, "")}' k, count(*)::int n, count(distinct visitor)::int visitors
     from pulse_events where ${w.sql} and name = $${w.params.length + 1}::text ${extra} group by 1 having props->>'${prop.replace(/[^a-z_]/g, "")}' is not null
     order by n desc, k limit 30`,
    [...w.params, name],
  );
  return rows.map((r) => ({ key: str(r.k), n: num(r.n), visitors: num(r.visitors) }));
}

export async function eventCounts(f: Filters): Promise<Tally[]> {
  const w = where(f);
  const rows = await query(`select name k, count(*)::int n, count(distinct visitor)::int visitors from pulse_events where ${w.sql} group by 1 order by n desc`, w.params);
  return rows.map((r) => ({ key: str(r.k), n: num(r.n), visitors: num(r.visitors) }));
}

export type Returning = { key: string; label: string; fresh: number; back: number };
/** Per day: visitors seen for the first time ever, and visitors who had been here before. */
export async function newAndReturning(f: Filters): Promise<Returning[]> {
  const w = where(f);
  const rows = await query(
    `with first as (select visitor, min((ts at time zone '${TZ}')::date) d0 from pulse_events group by 1),
          days as (select distinct visitor, (ts at time zone '${TZ}')::date d from pulse_events where ${w.sql} and name = 'pageview')
     select to_char(d, 'YYYY-MM-DD') k, count(*) filter (where d = d0)::int fresh, count(*) filter (where d > d0)::int back
     from days join first using (visitor) group by 1`,
    w.params,
  );
  const got = new Map(rows.map((r) => [str(r.k), r]));
  const out: Returning[] = [];
  for (let t = f.from.getTime(); t < f.to.getTime(); t += 86_400_000) {
    const key = new Date(t + KST).toISOString().slice(0, 10);
    const r = got.get(key);
    out.push({ key, label: `${Number(key.slice(5, 7))}.${Number(key.slice(8, 10))}`, fresh: num(r?.fresh), back: num(r?.back) });
  }
  return out;
}

export type Cohort = { week: string; size: number; back: number[] };
/** Weekly cohorts by first visit: how many came back 1, 2, ... weeks later. Not narrowed by the filters. */
export async function cohorts(weeks = 8, now = new Date()): Promise<Cohort[]> {
  const rows = await query(
    `with v as (select visitor, date_trunc('week', ts at time zone '${TZ}')::date w from pulse_events where name = 'pageview' group by 1, 2),
          f as (select visitor, min(w) w0 from v group by 1)
     select to_char(f.w0, 'YYYY-MM-DD') w0, ((v.w - f.w0) / 7)::int k, count(distinct v.visitor)::int n
     from v join f using (visitor) where f.w0 >= $1::date group by 1, 2 order by 1, 2`,
    [new Date(kstDayStart(now, weeks * 7).getTime() + KST).toISOString().slice(0, 10)],
  );
  const map = new Map<string, Cohort>();
  for (const r of rows) {
    const c = map.get(str(r.w0)) ?? { week: str(r.w0), size: 0, back: [] };
    if (num(r.k) === 0) c.size = num(r.n);
    else c.back[num(r.k) - 1] = num(r.n);
    map.set(c.week, c);
  }
  return [...map.values()];
}

/** Whether anything at all has been recorded, and since when. */
export async function totals(): Promise<{ events: number; since: string }> {
  const [r] = await query(`select count(*)::int n, coalesce(to_char(min(ts) at time zone '${TZ}', 'YYYY-MM-DD'), '') since from pulse_events`);
  return { events: num(r.n), since: str(r.since) };
}
