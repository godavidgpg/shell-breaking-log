"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";

type Point = { key: string; label: string; views: number; visitors: number };

const PAD = { l: 40, r: 64, t: 14, b: 26 };

/** A "nice" axis ceiling: 1, 2 or 5 times a power of ten, at least 4 so a quiet blog still gets whole-number ticks. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 5, 10].map((m) => m * p).find((v) => v >= max)!;
}

/**
 * Visitors and views over time: two lines on one axis (both are counts), a crosshair with the day's
 * numbers on hover, direct labels at the line ends, and the same data as a table underneath.
 */
export function TrendChart({ points }: { points: Point[] }) {
  const [at, setAt] = useState<number | null>(null);
  // The chart is drawn at the plot's real width, so its labels stay the same size on a phone.
  const plot = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(720);
  useEffect(() => {
    const el = plot.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setW(Math.max(280, Math.round(entry.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W < 480 ? 220 : 250;
  const top = ceiling(Math.max(...points.map((p) => Math.max(p.views, p.visitors)), 0));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (points.length === 1 ? iw / 2 : (i / (points.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const line = (k: "views" | "visitors") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join(" ");
  const every = Math.ceil(points.length / (W < 480 ? 4 : 8));
  const last = points.length - 1;
  // Keep the two end labels from sitting on top of each other.
  const endViews = y(points[last].views);
  let endVisitors = y(points[last].visitors);
  if (Math.abs(endViews - endVisitors) < 13) endVisitors = endViews + (points[last].visitors <= points[last].views ? 13 : -13);

  const move = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    setAt(Math.max(0, Math.min(last, Math.round(((px - PAD.l) / iw) * last))));
  };
  const p = at === null ? null : points[at];

  return (
    <figure className="an-trend">
      <ul className="an-legend">
        <li><i style={{ background: "var(--series-1)" }} />방문자</li>
        <li><i style={{ background: "var(--series-2)" }} />조회수</li>
      </ul>
      <div className="an-trend__plot" ref={plot}>
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="기간별 방문자와 조회수" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setAt(null)}>
          {[0, 0.25, 0.5, 0.75, 1].map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(top * t)} y2={y(top * t)} className="an-trend__grid" />
              <text x={PAD.l - 8} y={y(top * t) + 4} textAnchor="end" className="an-trend__tick">
                {Math.round(top * t)}
              </text>
            </g>
          ))}
          {points.map((pt, i) =>
            i % every === 0 ? (
              <text key={pt.key} x={x(i)} y={H - 7} textAnchor="middle" className="an-trend__tick">
                {pt.label}
              </text>
            ) : null,
          )}
          <path d={line("views")} className="an-trend__line" style={{ stroke: "var(--series-2)" }} />
          <path d={line("visitors")} className="an-trend__line" style={{ stroke: "var(--series-1)" }} />
          {points.length === 1 && (
            <>
              <circle cx={x(0)} cy={y(points[0].views)} r={4} style={{ fill: "var(--series-2)" }} />
              <circle cx={x(0)} cy={y(points[0].visitors)} r={4} style={{ fill: "var(--series-1)" }} />
            </>
          )}
          <text x={x(last) + 8} y={endViews + 4} className="an-trend__end">조회수</text>
          <text x={x(last) + 8} y={endVisitors + 4} className="an-trend__end">방문자</text>
          {p && at !== null && (
            <g>
              <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={PAD.t + ih} className="an-trend__cross" />
              <circle cx={x(at)} cy={y(p.views)} r={5} className="an-trend__dot" style={{ fill: "var(--series-2)" }} />
              <circle cx={x(at)} cy={y(p.visitors)} r={5} className="an-trend__dot" style={{ fill: "var(--series-1)" }} />
            </g>
          )}
        </svg>
        {p && at !== null && (
          <div className="an-tip" style={{ left: `${(x(at) / W) * 100}%` }} data-side={at > last / 2 ? "left" : "right"}>
            <b>{p.key.length > 10 ? `${p.key.slice(5, 10).replace("-", ".")} ${Number(p.key.slice(11))}시` : p.key}</b>
            <span><i style={{ background: "var(--series-1)" }} />방문자 {p.visitors.toLocaleString("ko-KR")}명</span>
            <span><i style={{ background: "var(--series-2)" }} />조회수 {p.views.toLocaleString("ko-KR")}회</span>
          </div>
        )}
      </div>
      <details className="an-table-toggle">
        <summary>표로 보기</summary>
        <table className="an-table">
          <thead>
            <tr><th>{points[0].key.length > 10 ? "시간" : "날짜"}</th><th className="num">방문자</th><th className="num">조회수</th></tr>
          </thead>
          <tbody>
            {points.map((pt) => (
              <tr key={pt.key}><td>{pt.key.length > 10 ? `${pt.key}시` : pt.key}</td><td className="num">{pt.visitors.toLocaleString("ko-KR")}</td><td className="num">{pt.views.toLocaleString("ko-KR")}</td></tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
