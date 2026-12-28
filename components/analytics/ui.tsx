import Link from "next/link";
import type { ReactNode } from "react";
import type { Cohort, Funnel as FunnelSteps, Returning } from "@/lib/analytics/queries";

/** Shared pieces of the visit dashboard (/admin/analytics). All server-rendered; the styles are under "Analytics dashboard" in globals.css. */

export const n0 = (n: number) => Math.round(n).toLocaleString("ko-KR");
export const pct = (part: number, whole: number) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "–");
export function duration(seconds: number) {
  const s = Math.round(seconds);
  if (s < 60) return `${s}초`;
  const m = Math.floor(s / 60);
  return m < 60 ? `${m}분 ${s % 60}초` : `${Math.floor(m / 60)}시간 ${m % 60}분`;
}

const CHANNEL: Record<string, string> = { direct: "직접 방문", search: "검색", social: "SNS", referral: "다른 사이트", email: "메일" };
const DEVICE: Record<string, string> = { desktop: "데스크톱", mobile: "휴대폰", tablet: "태블릿" };
const regions = new Intl.DisplayNames(["ko"], { type: "region" });
export const channelName = (k: string) => CHANNEL[k] ?? k;
export const deviceName = (k: string) => DEVICE[k] ?? (k || "알 수 없음");
export function countryName(code: string) {
  if (!code) return "알 수 없음";
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

export function Panel({ title, note, children, wide }: { title: string; note?: string; children: ReactNode; wide?: boolean }) {
  return (
    <section className={wide ? "an-panel an-panel--wide" : "an-panel"}>
      <header className="an-panel__head">
        <h2>{title}</h2>
        {note && <p>{note}</p>}
      </header>
      {children}
    </section>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="an-empty">{children}</p>;
}

/** One headline number, with how it moved against the period before. */
export function Kpi({ label, value, now, before, hint }: { label: string; value: string; now?: number; before?: number; hint?: string }) {
  let move: ReactNode = null;
  if (now !== undefined && before !== undefined) {
    if (before === 0) move = now > 0 ? <span className="an-kpi__move">이전 기간에는 없었어요</span> : null;
    else {
      const d = Math.round(((now - before) / before) * 100);
      move = <span className="an-kpi__move">{d === 0 ? "이전 기간과 같아요" : `이전 기간보다 ${d > 0 ? "▲" : "▼"} ${Math.abs(d)}%`}</span>;
    }
  }
  return (
    <div className="an-kpi" title={hint}>
      <dt>{label}</dt>
      <dd>{value}</dd>
      {move}
    </div>
  );
}

export type Bar = { key: string; label: string; value: number; sub?: string; href?: string; active?: boolean };
/** A ranked list where the bar behind each row is its share of the largest row. A row with an href narrows the dashboard to it. */
export function BarList({ rows, unit = "명", empty = "아직 기록이 없어요." }: { rows: Bar[]; unit?: string; empty?: string }) {
  if (rows.length === 0) return <Empty>{empty}</Empty>;
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ol className="an-bars">
      {rows.map((r) => {
        const inner = (
          <>
            <span className="an-bars__fill" style={{ width: `${(r.value / max) * 100}%` }} aria-hidden="true" />
            <span className="an-bars__label">{r.label}</span>
            <span className="an-bars__value">
              <b>{n0(r.value)}</b>
              {unit}
              {r.sub && <small>{r.sub}</small>}
            </span>
          </>
        );
        return (
          <li key={r.key} className={r.active ? "is-active" : undefined}>
            {r.href ? (
              <Link href={r.href} prefetch={false} title={r.active ? "이 조건 풀기" : "이 조건으로 좁혀 보기"}>
                {inner}
              </Link>
            ) : (
              <div>{inner}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Steps where each bar is the share of the first step, and the note is the share kept from the step before. */
export function Funnel({ steps }: { steps: FunnelSteps }) {
  const top = steps[0]?.n ?? 0;
  if (top === 0) return <Empty>글을 연 방문자가 아직 없어요.</Empty>;
  return (
    <ol className="an-funnel">
      {steps.map((s, i) => (
        <li key={s.label}>
          <span className="an-funnel__label">{s.label}</span>
          <span className="an-funnel__track">
            <span style={{ width: `${Math.max((s.n / top) * 100, s.n > 0 ? 1.5 : 0)}%` }} />
          </span>
          <span className="an-funnel__value">
            <b>{n0(s.n)}</b>명 <small>{pct(s.n, top)}</small>
          </span>
          <span className="an-funnel__kept">{i === 0 ? "" : `앞 단계의 ${pct(s.n, steps[i - 1].n)}`}</span>
        </li>
      ))}
    </ol>
  );
}

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
/** Views by weekday and hour. One hue, light to dark; the count is in each cell's title and label. */
export function Heat({ grid }: { grid: number[][] }) {
  const max = Math.max(...grid.flat());
  if (max === 0) return <Empty>아직 기록이 없어요.</Empty>;
  const order = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  return (
    <div className="an-heat" role="table" aria-label="요일과 시간대별 조회수">
      <div className="an-heat__row an-heat__row--head" role="row">
        <span />
        {Array.from({ length: 24 }, (_, h) => (
          <span key={h} role="columnheader">
            {h % 3 === 0 ? h : ""}
          </span>
        ))}
      </div>
      {order.map((d) => (
        <div key={d} className="an-heat__row" role="row">
          <span role="rowheader">{DAYS[d]}</span>
          {grid[d].map((n, h) => (
            <span
              key={h}
              role="cell"
              className="an-heat__cell"
              style={n ? { background: `color-mix(in oklab, var(--series-1) ${Math.round(18 + (n / max) * 82)}%, var(--bg))` } : undefined}
              title={`${DAYS[d]}요일 ${h}시 · ${n0(n)}회`}
              aria-label={`${DAYS[d]}요일 ${h}시 ${n}회`}
            />
          ))}
        </div>
      ))}
      <p className="an-heat__legend">
        적음 <i style={{ background: "color-mix(in oklab, var(--series-1) 18%, var(--bg))" }} />
        <i style={{ background: "color-mix(in oklab, var(--series-1) 45%, var(--bg))" }} />
        <i style={{ background: "color-mix(in oklab, var(--series-1) 72%, var(--bg))" }} />
        <i style={{ background: "var(--series-1)" }} /> 많음 · 가장 많은 칸 {n0(max)}회 · 한국 시간
      </p>
    </div>
  );
}

/** New and returning visitors per day, stacked. The numbers are in the table underneath. */
export function NewReturning({ days }: { days: Returning[] }) {
  const max = Math.max(...days.map((d) => d.fresh + d.back), 0);
  if (max === 0) return <Empty>아직 기록이 없어요.</Empty>;
  const every = Math.ceil(days.length / 6);
  return (
    <div className="an-stack">
      <ul className="an-legend">
        <li><i style={{ background: "var(--series-1)" }} />처음 온 방문자</li>
        <li><i style={{ background: "var(--series-2)" }} />다시 온 방문자</li>
        <li>가장 많은 날 {n0(max)}명</li>
      </ul>
      <ol className="an-stack__plot" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
        {days.map((d, i) => (
          <li key={d.key} title={`${d.key} · 처음 ${n0(d.fresh)}명, 다시 ${n0(d.back)}명`}>
            <span className="an-stack__bar">
              {d.back > 0 && <i style={{ height: `${(d.back / max) * 100}%`, background: "var(--series-2)" }} />}
              {d.fresh > 0 && <i style={{ height: `${(d.fresh / max) * 100}%`, background: "var(--series-1)" }} />}
            </span>
            <span className="an-stack__tick">{i % every === 0 ? d.label : ""}</span>
          </li>
        ))}
      </ol>
      <details className="an-table-toggle">
        <summary>표로 보기</summary>
        <table className="an-table">
          <thead>
            <tr><th>날짜</th><th className="num">처음 온 방문자</th><th className="num">다시 온 방문자</th></tr>
          </thead>
          <tbody>
            {days.filter((d) => d.fresh + d.back > 0).map((d) => (
              <tr key={d.key}><td>{d.key}</td><td className="num">{n0(d.fresh)}</td><td className="num">{n0(d.back)}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

/** Weekly cohorts: of the visitors first seen in a week, the share seen again N weeks later. */
export function CohortTable({ cohorts, weeks }: { cohorts: Cohort[]; weeks: number }) {
  if (cohorts.length === 0) return <Empty>아직 기록이 없어요.</Empty>;
  return (
    <div className="an-scroll">
      <table className="an-table an-cohort">
        <thead>
          <tr>
            <th>처음 온 주</th>
            <th className="num">방문자</th>
            {Array.from({ length: weeks }, (_, i) => (
              <th key={i} className="num">{i + 1}주 뒤</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {cohorts.map((c, row) => (
            <tr key={c.week}>
              <td>{c.week} 주</td>
              <td className="num">{n0(c.size)}</td>
              {Array.from({ length: weeks }, (_, i) => {
                // A week that has not happened yet is not a zero.
                const reached = cohorts.length - 1 - row > i;
                const n = c.back[i] ?? 0;
                const share = c.size ? n / c.size : 0;
                return (
                  <td key={i} className="num" style={reached && n ? { background: `color-mix(in oklab, var(--series-1) ${Math.round(12 + share * 60)}%, var(--bg))` } : undefined}>
                    {reached ? (n ? `${Math.round(share * 100)}%` : "0%") : ""}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
