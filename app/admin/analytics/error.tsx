"use client";

/** Shown when the visit database cannot be reached (a cold start, a dropped connection). The blog itself is not affected. */
export default function AnalyticsError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="an">
      <div className="an-top">
        <h1>방문 통계</h1>
      </div>
      <section className="an-panel mt-6">
        <header className="an-panel__head">
          <h2>방문 기록을 불러오지 못했어요</h2>
        </header>
        <p className="text-sm leading-7 text-muted">
          데이터베이스가 잠들어 있다가 깨어나는 중일 수 있어요. 잠시 뒤에 다시 시도해 주세요. 블로그 글과 방문 기록 수집에는 영향이 없어요.
        </p>
        <button type="button" className="btn btn--line mt-4" onClick={() => retry()}>
          다시 불러오기
        </button>
      </section>
    </div>
  );
}
