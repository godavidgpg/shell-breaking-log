import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { TrendChart } from "@/components/analytics/TrendChart";
import { BarList, channelName, CohortTable, countryName, deviceName, duration, Empty, Funnel, Heat, Kpi, n0, NewReturning, Panel, pct, type Bar } from "@/components/analytics/ui";
import { dbMode } from "@/lib/analytics/db";
import * as q from "@/lib/analytics/queries";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

export const metadata: Metadata = { title: "방문 통계" };

type Params = Record<string, string | string[] | undefined>;

const TABS = [
  { id: "overview", label: "개요" },
  { id: "content", label: "콘텐츠" },
  { id: "sources", label: "유입" },
  { id: "visitors", label: "방문자" },
  { id: "events", label: "이벤트" },
  { id: "retention", label: "재방문" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const DIM_LABEL: Record<q.Dimension, string> = { path: "페이지", source: "유입 사이트", channel: "유입 종류", utm: "캠페인 출처", country: "국가", city: "도시", device: "기기", browser: "브라우저", os: "운영체제" };

function dimValue(dim: q.Dimension, v: string) {
  if (dim === "channel") return channelName(v);
  if (dim === "country") return countryName(v);
  if (dim === "device") return deviceName(v);
  if (dim === "source") return v || "직접 방문";
  return v || "없음";
}

export default function AnalyticsPage({ searchParams }: PageProps<"/admin/analytics">) {
  return (
    <div className="an">
      <Suspense fallback={<p className="an-empty">방문 기록을 불러오는 중이에요…</p>}>
        <Dashboard searchParams={searchParams as Promise<Params>} />
      </Suspense>
    </div>
  );
}

async function Dashboard({ searchParams }: { searchParams: Promise<Params> }) {
  const sp = await searchParams;
  // Everything below depends on the clock (session expiry, "today"), so it is rendered per request only.
  await connection();
  // proxy.ts already guards /admin; this is the second lock on the data itself.
  if (!verifySession((await cookies()).get(SESSION_COOKIE)?.value)) redirect("/admin/login?next=/admin/analytics");

  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]![0] : sp[k]) as string | undefined;
  const tab: Tab = TABS.find((t) => t.id === one("tab"))?.id ?? "overview";
  const f = q.parseFilters(sp);

  /** A dashboard link that keeps the current range and filters, with some keys changed (undefined removes one). */
  const href = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams();
    const current: Record<string, string | undefined> = { tab: tab === "overview" ? undefined : tab, range: f.range === "30d" ? undefined : f.range, ...f.by, ...changes };
    for (const [k, v] of Object.entries(current)) if (v !== undefined) next.set(k, v);
    const s = next.toString();
    return s ? `/admin/analytics?${s}` : "/admin/analytics";
  };
  /** Clicking a row narrows to it; clicking the active row lifts the filter. */
  const narrow = (dim: q.Dimension, key: string) => href({ [dim]: f.by[dim] === key ? undefined : key, v: undefined, p: undefined });
  const bars = (dim: q.Dimension, rows: q.Slice[]): Bar[] =>
    rows.map((r) => ({ key: r.key, label: dimValue(dim, r.key), value: r.visitors, sub: `조회 ${n0(r.views)}`, href: narrow(dim, r.key), active: f.by[dim] === r.key }));

  const head = (
    <>
      <div className="an-top">
        <h1>방문 통계</h1>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <Suspense fallback={null}>
            <LiveBadge />
          </Suspense>
          <Link href="/admin" className="text-muted hover:text-fg">글 관리</Link>
          <form method="post" action="/api/admin/logout">
            <button type="submit" className="text-muted hover:text-fg">로그아웃</button>
          </form>
        </div>
      </div>
      <nav className="an-nav" aria-label="통계 보기">
        <div className="an-tabs">
          {TABS.map((t) => (
            <Link key={t.id} href={href({ tab: t.id === "overview" ? undefined : t.id, v: undefined, p: undefined })} aria-current={t.id === tab ? "page" : undefined} prefetch={false}>
              {t.label}
            </Link>
          ))}
        </div>
        <div className="an-ranges" aria-label="기간">
          {q.RANGES.map((r) => (
            <Link key={r.id} href={href({ range: r.id === "30d" ? undefined : r.id, p: undefined })} aria-current={r.id === f.range ? "true" : undefined} prefetch={false}>
              {r.label}
            </Link>
          ))}
        </div>
      </nav>
      {Object.keys(f.by).length > 0 && (
        <p className="an-chips">
          좁혀 보는 중:
          {(Object.entries(f.by) as [q.Dimension, string][]).map(([k, v]) => (
            <Link key={k} href={href({ [k]: undefined })} title="이 조건 풀기" prefetch={false}>
              <span>
                {DIM_LABEL[k]}: {dimValue(k, v)}
              </span>
              ✕
            </Link>
          ))}
        </p>
      )}
    </>
  );

  if (dbMode() === "none") return <>{head}<Setup /></>;
  const all = await q.totals();
  if (all.events === 0) return <>{head}<NothingYet /></>;

  const foot = (
    <p className="an-foot">
      {all.since}부터 기록했어요. 날짜와 시간은 한국 시간이에요. 방문자는 브라우저마다 만든 무작위 번호로 구분하고, IP 주소와 쿠키는 저장하지 않아요. 검색 로봇은 빼요.
      <br />
      관리자로 로그인한 적이 있는 브라우저의 방문은 세지 않아요. 휴대폰처럼 다른 기기에서 본 내 방문을 빼려면 그 기기에서 이 관리자 화면에 한 번 로그인하면 돼요.
    </p>
  );

  if (tab === "overview") {
    const [now, before, points, top, sources, countries, devices, grid] = await Promise.all([
      q.kpis(f), q.kpis(q.previous(f)), q.trend(f), q.breakdown(f, "path", 8), q.breakdown(f, "source", 8), q.breakdown(f, "country", 8), q.breakdown(f, "device", 4), q.heatmap(f),
    ]);
    const per = (k: q.Kpis) => (k.sessions ? k.views / k.sessions : 0);
    const stay = (k: q.Kpis) => (k.sessions ? k.seconds / k.sessions : 0);
    const bounce = (k: q.Kpis) => (k.sessions ? k.bounces / k.sessions : 0);
    return (
      <>
        {head}
        <dl className="an-kpis">
          <Kpi label="방문자" value={`${n0(now.visitors)}명`} now={now.visitors} before={before.visitors} hint="기간 안에 한 번이라도 들어온 서로 다른 브라우저 수" />
          <Kpi label="방문" value={`${n0(now.sessions)}번`} now={now.sessions} before={before.sessions} hint="30분 넘게 쉬었다 돌아오면 새 방문으로 세요" />
          <Kpi label="조회수" value={`${n0(now.views)}회`} now={now.views} before={before.views} hint="페이지를 연 횟수" />
          <Kpi label="방문당 조회" value={`${per(now).toFixed(1)}쪽`} now={per(now)} before={per(before)} />
          <Kpi label="방문당 머문 시간" value={duration(stay(now))} now={stay(now)} before={stay(before)} hint="화면에 실제로 보인 시간만 세요. 다른 탭에 가 있던 시간은 빼요" />
          <Kpi label="한 쪽만 보고 나간 방문" value={pct(now.bounces, now.sessions)} now={bounce(now)} before={bounce(before)} />
        </dl>
        <div className="an-grid">
          <Panel title={f.days <= 1 ? "시간대별 방문자와 조회수" : "날짜별 방문자와 조회수"} wide>
            <TrendChart points={points} />
          </Panel>
          <Panel title="많이 본 페이지" note="방문자 수 기준 · 누르면 그 페이지만 봐요">
            <BarList rows={bars("path", top)} />
          </Panel>
          <Panel title="어디서 왔나" note="유입 사이트">
            <BarList rows={bars("source", sources)} />
          </Panel>
          <Panel title="국가">
            <BarList rows={bars("country", countries)} />
          </Panel>
          <Panel title="기기">
            <BarList rows={bars("device", devices)} />
          </Panel>
          <Panel title="언제 많이 보나" note="요일과 시간대별 조회수" wide>
            <div className="an-scroll">
              <Heat grid={grid} />
            </div>
          </Panel>
        </div>
        {foot}
      </>
    );
  }

  if (tab === "content") {
    const [rows, steps] = await Promise.all([q.pages(f), q.funnel(f)]);
    return (
      <>
        {head}
        <div className="an-grid">
          <Panel title="글 독자가 어디까지 가나" note="글(/posts)을 연 방문자 기준" wide>
            <Funnel steps={steps} />
          </Panel>
          <Panel title="페이지별 읽힌 정도" note="머문 시간과 읽은 깊이는 측정된 조회만으로 낸 평균이에요" wide>
            {rows.length === 0 ? (
              <Empty>아직 기록이 없어요.</Empty>
            ) : (
              <div className="an-scroll">
                <table className="an-table">
                  <thead>
                    <tr>
                      <th>페이지</th>
                      <th className="num">조회</th>
                      <th className="num">방문자</th>
                      <th className="num" title="이 페이지로 사이트에 들어온 방문 수">첫 페이지</th>
                      <th className="num">머문 시간</th>
                      <th className="num" title="화면에 보인 부분이 페이지 전체의 몇 %까지였는지">읽은 깊이</th>
                      <th className="num">절반 넘게</th>
                      <th className="num">끝까지</th>
                      <th className="num" title="카드뉴스가 있는 글에서 마지막 카드까지 넘긴 비율">카드 끝까지</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.path}>
                        <td className="wrap">
                          <Link href={narrow("path", r.path)} prefetch={false}>{r.title.split(" | ")[0] || r.path}</Link>
                          <small>{r.path}</small>
                        </td>
                        <td className="num">{n0(r.views)}</td>
                        <td className="num">{n0(r.visitors)}</td>
                        <td className="num">{n0(r.entries)}</td>
                        <td className="num">{r.measured ? duration(r.seconds) : "–"}</td>
                        <td className="num">{r.measured ? `${Math.round(r.depth)}%` : "–"}</td>
                        <td className="num">{pct(r.half, r.measured)}</td>
                        <td className="num">{pct(r.full, r.measured)}</td>
                        <td className="num">{r.deckViews ? `${pct(r.deckDone, r.deckViews)} · 평균 ${r.cardsAvg.toFixed(1)}/${r.cardsTotal}장` : "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>
        {foot}
      </>
    );
  }

  if (tab === "sources") {
    const dims: q.Dimension[] = ["channel", "source", "utm", "country", "city", "device", "browser", "os"];
    const lists = await Promise.all(dims.map((d) => q.breakdown(f, d, 12)));
    const title: Record<string, string> = { channel: "유입 종류", source: "유입 사이트", utm: "캠페인 출처 (utm_source)", country: "국가", city: "도시", device: "기기", browser: "브라우저", os: "운영체제" };
    return (
      <>
        {head}
        <div className="an-grid">
          {dims.map((d, i) => (
            <Panel key={d} title={title[d]} note={i === 0 ? "방문자 수 기준 · 누르면 좁혀 봐요" : undefined}>
              <BarList rows={bars(d, d === "utm" ? lists[i].filter((r) => r.key) : lists[i])} empty={d === "utm" ? "utm_source가 붙은 링크로 들어온 방문이 아직 없어요." : undefined} />
            </Panel>
          ))}
        </div>
        {foot}
      </>
    );
  }

  if (tab === "visitors") {
    const id = one("v");
    if (id && /^[a-z0-9]{8,32}$/.test(id)) return <>{head}<VisitorDetail id={id} back={href({ v: undefined })} />{foot}</>;
    const page = Math.max(0, Math.min(1000, Number(one("p")) || 0));
    const { rows, total } = await q.visitors(f, page);
    return (
      <>
        {head}
        <div className="an-grid">
          <Panel title={`방문자 ${n0(total)}명`} note="마지막으로 본 순서 · 누르면 그 사람이 본 순서를 보여 줘요" wide>
            {rows.length === 0 ? (
              <Empty>조건에 맞는 방문자가 없어요.</Empty>
            ) : (
              <div className="an-scroll">
                <table className="an-table">
                  <thead>
                    <tr>
                      <th>방문자</th>
                      <th>마지막 방문</th>
                      <th>어디서</th>
                      <th>지역</th>
                      <th>기기</th>
                      <th className="num">방문</th>
                      <th className="num">조회</th>
                      <th>마지막으로 본 페이지</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <Link href={href({ v: r.id })} prefetch={false} className="font-mono font-semibold">{r.id.slice(0, 6)}</Link>{" "}
                          {r.firstEver === r.first ? <span className="an-tag an-tag--new">처음</span> : <span className="an-tag">다시 옴</span>}
                        </td>
                        <td className="whitespace-nowrap">{r.last.slice(5).replace("-", ".")}</td>
                        <td>{r.source || channelName(r.channel)}</td>
                        <td>{[countryName(r.country), r.city].filter(Boolean).join(" · ")}</td>
                        <td>{[deviceName(r.device), r.browser].filter(Boolean).join(" · ")}</td>
                        <td className="num">{n0(r.sessions)}</td>
                        <td className="num">{n0(r.views)}</td>
                        <td><small>{r.lastPath}</small></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-4 flex gap-4 text-sm">
              {page > 0 && <Link href={href({ p: page > 1 ? String(page - 1) : undefined })} className="an-linkish" prefetch={false}>← 최근 방문자</Link>}
              {(page + 1) * 50 < total && <Link href={href({ p: String(page + 1) })} className="an-linkish" prefetch={false}>이전 방문자 →</Link>}
            </p>
          </Panel>
        </div>
        {foot}
      </>
    );
  }

  if (tab === "events") {
    const [counts, taps, outs, words, feed] = await Promise.all([q.eventCounts(f), q.tally(f, "tap", "id"), q.tally(f, "click_out", "href"), q.tally(f, "pageview", "q"), q.recent(f)]);
    const NAMES: Record<string, string> = { pageview: "페이지 열기", leave: "읽은 정도 보고", click_out: "바깥 링크 누름", tap: "단추 누름" };
    const tally = (rows: q.Tally[], label: (k: string) => string): Bar[] => rows.map((r) => ({ key: r.key, label: label(r.key), value: r.n, sub: `${n0(r.visitors)}명` }));
    return (
      <>
        {head}
        <div className="an-grid">
          <Panel title="기록된 이벤트" note="횟수 기준">
            <BarList unit="회" rows={tally(counts, (k) => NAMES[k] ?? k)} />
          </Panel>
          <Panel title="누른 단추">
            <BarList unit="회" rows={tally(taps, (k) => TAP_NAMES[k] ?? k)} empty="아직 누른 사람이 없어요." />
          </Panel>
          <Panel title="눌러서 나간 바깥 링크">
            <BarList unit="회" rows={tally(outs, (k) => k)} empty="아직 누른 사람이 없어요." />
          </Panel>
          <Panel title="블로그 안에서 검색한 말">
            <BarList unit="회" rows={tally(words, (k) => k)} empty="아직 검색한 사람이 없어요." />
          </Panel>
          <Panel title="방금 있었던 일" note={`최근 ${feed.length}건`} wide>
            <div className="an-scroll">
              <table className="an-table">
                <thead>
                  <tr><th>시각</th><th>방문자</th><th>무엇을</th><th>페이지</th><th>자세히</th></tr>
                </thead>
                <tbody>
                  {feed.map((e, i) => (
                    <tr key={i}>
                      <td className="whitespace-nowrap font-mono">{e.at.slice(5).replace("-", ".")}</td>
                      <td><Link href={href({ tab: "visitors", v: e.visitor })} prefetch={false} className="font-mono">{e.visitor.slice(0, 6)}</Link></td>
                      <td className="whitespace-nowrap">{NAMES[e.name] ?? e.name}</td>
                      <td><small>{e.path}</small></td>
                      <td className="wrap"><small>{describe(e)}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>
        {foot}
      </>
    );
  }

  const WEEKS = 8;
  const [days, groups] = await Promise.all([q.newAndReturning(f), q.cohorts(WEEKS)]);
  return (
    <>
      {head}
      <div className="an-grid">
        <Panel title="처음 온 사람과 다시 온 사람" note="날짜별 방문자" wide>
          <NewReturning days={days} />
        </Panel>
        <Panel title="다시 오는 비율" note="처음 온 주가 같은 방문자 가운데 N주 뒤에 또 온 비율 · 기간과 조건에 상관없이 최근 8주" wide>
          <CohortTable cohorts={groups} weeks={WEEKS} />
        </Panel>
      </div>
      {foot}
    </>
  );
}

/** What an event's properties say, in words. */
const TAP_NAMES: Record<string, string> = { follow_open: "팔로우 단추", follow_submit: "팔로우 이메일 보냄" };

function describe(e: q.Happening) {
  const p = e.props;
  if (e.name === "leave") return [`${duration(Number(p.sec ?? 0))} 봄`, `${p.depth ?? 0}%까지`, p.cards_total ? `카드 ${p.cards}/${p.cards_total}장` : ""].filter(Boolean).join(" · ");
  // A link whose text is its own address needs saying once.
  if (e.name === "click_out") return [String(p.href ?? "").includes(String(p.label ?? "")) ? "" : p.label, p.href].filter(Boolean).join(" → ");
  if (e.name === "tap") return TAP_NAMES[String(p.id)] ?? String(p.id ?? "");
  return p.q ? `검색어: ${p.q}` : e.title.split(" | ")[0];
}

async function LiveBadge() {
  await connection();
  if (dbMode() === "none") return null;
  const now = await q.live();
  return (
    <span className={now.visitors ? "an-live is-on" : "an-live"} title={now.pages.map((p) => `${p.path} ${p.n}명`).join("\n") || "최근 5분 동안 들어온 사람이 없어요"}>
      <i />
      지금 <b>{n0(now.visitors)}명</b> 보는 중
    </span>
  );
}

async function VisitorDetail({ id, back }: { id: string; back: string }) {
  const events = await q.visitorEvents(id);
  if (events.length === 0) return <Empty>이 방문자의 기록이 없어요. <Link href={back} className="an-linkish">방문자 목록으로</Link></Empty>;
  // Group into visits; fold each page's reading reports into the page it belongs to.
  const sessions: { id: string; events: q.Happening[] }[] = [];
  for (const e of events) {
    const last = sessions.at(-1);
    if (last?.id === e.session) last.events.push(e);
    else sessions.push({ id: e.session, events: [e] });
  }
  const first = events[0];
  const views = events.filter((e) => e.name === "pageview").length;
  return (
    <div className="mt-5">
      <p className="text-sm"><Link href={back} className="an-linkish" prefetch={false}>← 방문자 목록</Link></p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">방문자 <span className="font-mono">{id.slice(0, 6)}</span></h2>
          <p className="mt-1 text-sm text-muted">
            {[countryName(first.country), first.city].filter(Boolean).join(" · ")} · {deviceName(first.device)} · {first.browser} · {first.os}
            <br />
            처음 본 날 {first.at.slice(0, 16)} · 방문 {n0(sessions.length)}번 · 조회 {n0(views)}회
          </p>
        </div>
        <form method="post" action="/api/admin/analytics/forget">
          <input type="hidden" name="visitor" value={id} />
          <button type="submit" className="an-danger" title="이 방문자의 기록을 모두 지워요. 되돌릴 수 없어요.">이 방문자는 나예요 · 기록 지우기</button>
        </form>
      </div>
      <ol className="an-timeline mt-5">
        {sessions.toReversed().map((s) => {
          const reading = new Map<string, q.Happening["props"]>();
          for (const e of s.events) {
            if (e.name !== "leave") continue;
            const had = reading.get(e.pv);
            if (!had || Number(e.props.sec ?? 0) >= Number(had.sec ?? 0)) reading.set(e.pv, e.props);
          }
          const steps = s.events.filter((e) => e.name !== "leave");
          const total = [...reading.values()].reduce((a, p) => a + Number(p.sec ?? 0), 0);
          return (
            <li key={s.id} className="an-session">
              <header>
                <b>{s.events[0].at.slice(0, 16)}</b>
                <span>{s.events[0].source ? `${s.events[0].source}에서 옴` : channelName(s.events[0].channel)}</span>
                <span>화면에 머문 시간 {duration(total)}</span>
              </header>
              <ol className="an-steps">
                {steps.map((e, i) => {
                  const r = e.name === "pageview" ? reading.get(e.pv) : undefined;
                  return (
                    <li key={i}>
                      <time>{e.at.slice(11)}</time>
                      <div>
                        {e.name === "pageview" ? <>{e.title.split(" | ")[0] || e.path}</> : <>{e.name === "click_out" ? "바깥 링크 누름" : "단추 누름"} · {describe(e)}</>}
                        <small>
                          {e.name === "pageview" && e.path}
                          {r && ` · ${duration(Number(r.sec ?? 0))} 봄 · ${r.depth ?? 0}%까지${r.cards_total ? ` · 카드 ${r.cards}/${r.cards_total}장` : ""}`}
                          {e.name === "pageview" && e.props.q ? ` · 검색어: ${e.props.q}` : ""}
                        </small>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function NothingYet() {
  return (
    <div className="an-grid">
      <Panel title="아직 기록된 방문이 없어요" wide>
        <p className="text-sm leading-7 text-muted">
          저장소는 연결됐어요. 누군가 블로그를 열면 여기에 바로 나타나요.
          <br />
          직접 확인하려면 로그인하지 않은 다른 브라우저나 시크릿 창으로 블로그를 열어 보세요. 이 브라우저의 방문은 관리자라서 세지 않아요.
        </p>
      </Panel>
    </div>
  );
}

function Setup() {
  return (
    <div className="an-grid">
      <Panel title="방문 기록을 쌓을 저장소가 아직 없어요" wide>
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-7">
          <li>
            터미널에서 블로그 폴더로 가서 아래 명령을 실행하고, 요금제는 <b>Free</b>를 골라요. 약관 동의는 본인이 해야 해요.
            <pre className="mt-2 overflow-x-auto rounded-lg bg-card px-4 py-3 font-mono text-[13px]">npx vercel integration add neon --no-env-pull</pre>
          </li>
          <li>Vercel이 프로젝트에 <code className="font-mono">DATABASE_URL</code>을 넣어 줘요. 값을 따로 복사할 필요는 없어요.</li>
          <li>다시 배포하면 이 화면이 통계로 바뀌어요.</li>
        </ol>
      </Panel>
    </div>
  );
}
