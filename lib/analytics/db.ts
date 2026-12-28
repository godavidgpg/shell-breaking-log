/**
 * Where visit events are stored. Production uses Neon Postgres over HTTP (DATABASE_URL, set by the
 * Vercel integration). With ANALYTICS_LOCAL_DB=<folder> an in-process Postgres (PGlite) is used
 * instead, so the dashboard can be developed and tested without touching the real data.
 * With neither, nothing is stored and the dashboard explains what to connect.
 */
export type Row = Record<string, unknown>;
type Runner = (text: string, params: unknown[]) => Promise<Row[]>;

export function dbMode(): "local" | "neon" | "none" {
  if (process.env.ANALYTICS_LOCAL_DB) return "local";
  if (process.env.DATABASE_URL || process.env.POSTGRES_URL) return "neon";
  return "none";
}

const SCHEMA = [
  `create table if not exists pulse_events (
    id bigserial primary key,
    ts timestamptz not null default now(),
    name text not null,
    visitor text not null,
    session text not null,
    pv text,
    path text not null,
    title text,
    referrer text,
    ref_host text,
    channel text not null default 'direct',
    utm_source text,
    utm_medium text,
    utm_campaign text,
    country text,
    region text,
    city text,
    device text,
    browser text,
    os text,
    lang text,
    tz text,
    sw int,
    sh int,
    props jsonb
  )`,
  `create index if not exists pulse_events_ts on pulse_events (ts)`,
  `create index if not exists pulse_events_name_ts on pulse_events (name, ts)`,
  `create index if not exists pulse_events_visitor on pulse_events (visitor, ts)`,
  `create index if not exists pulse_events_session on pulse_events (session, ts)`,
];

// Kept on globalThis: each route is bundled on its own, and two copies of this module must not open
// the local database twice (the second copy would not see what the first one wrote).
const shared = globalThis as typeof globalThis & { __pulseDb?: Promise<Runner> };

async function connect(): Promise<Runner> {
  let run: Runner;
  if (dbMode() === "local") {
    const { PGlite } = await import("@electric-sql/pglite");
    const db = new PGlite(process.env.ANALYTICS_LOCAL_DB);
    run = async (text, params) => (await db.query<Row>(text, params)).rows;
  } else {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon((process.env.DATABASE_URL || process.env.POSTGRES_URL)!);
    run = async (text, params) => (await sql.query(text, params)) as Row[];
  }
  // One round trip when the table is already there, which is every start but the first.
  const [{ t }] = await run(`select to_regclass('pulse_events')::text as t`, []);
  if (!t) for (const statement of SCHEMA) await run(statement, []);
  return run;
}

/** Runs one parameterized statement. Throws when no store is connected: check dbMode() first. */
export async function query<T extends Row = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  if (dbMode() === "none") throw new Error("no analytics store is connected");
  const ready = (shared.__pulseDb ??= connect());
  try {
    return (await (await ready)(text, params)) as T[];
  } catch (e) {
    // A failed connection must not be remembered, or one cold-start hiccup would break the instance for good.
    if (!(await ready.then(() => true, () => false)) && shared.__pulseDb === ready) shared.__pulseDb = undefined;
    throw e;
  }
}
