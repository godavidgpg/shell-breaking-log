"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Post } from "@/lib/posts";
import { seoAutoFix, seoCheck, seoScore } from "@/lib/seo-check";
import { site } from "@/lib/site";
import { Markdown } from "./Markdown";

const today = () => new Date().toISOString().slice(0, 10);

const slugify = (s: string) =>
  s
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);

const TEMPLATE = `결론부터: 이 글에서 무엇을 만들었고, 어떤 문제를 겪었고, 무엇을 배웠는지 3~4문장으로 먼저 요약합니다. (AI 검색과 독자 모두 이 첫 문단을 가장 많이 봅니다.)

## 무엇을 만들려고 했나요?

프로젝트의 목표와 배경. 왜 이걸 하려고 했는지.

## 어떻게 만들었나요?

핵심 흐름을 단계별로. 코드가 있으면 짧게.

\`\`\`ts
// 핵심 코드 한 조각
\`\`\`

## 어디서 막혔고 어떻게 풀었나요?

삽질 기록. 에러 메시지, 시도한 것, 최종 해결.

## 배운 점과 다음 할 일

- 배운 점 1
- 다음에 시도할 것

참고한 자료: [공식 문서](https://example.com) · 관련 글: [소개](/about)
`;

type Fields = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string;
  category: string;
  cover: string;
  project: string;
  draft: boolean;
  content: string;
};

export function Editor({ initial }: { initial: Post | null }) {
  const isNew = !initial;
  const router = useRouter();
  const [f, setF] = useState<Fields>({
    slug: initial?.slug ?? "",
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    date: initial?.date ?? today(),
    tags: initial?.tags.join(", ") ?? "",
    category: initial?.category ?? site.categories[0],
    cover: initial?.cover ?? "",
    project: initial?.project ?? "",
    draft: initial?.draft ?? false,
    content: initial?.content ?? "",
  });
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const [status, setStatus] = useState<{ kind: "idle" | "saving" | "ok" | "error"; text: string }>({ kind: "idle", text: "" });

  const tags = f.tags.split(",").map((t) => t.trim()).filter(Boolean);
  const checks = seoCheck({ title: f.title, description: f.description, content: f.content, tags });
  const score = seoScore(checks);

  const set = <K extends keyof Fields>(k: K, v: Fields[K]) => setF((p) => ({ ...p, [k]: v }));

  async function save() {
    if (!f.slug || !f.title) return setStatus({ kind: "error", text: "제목과 슬러그는 필수예요." });
    setStatus({ kind: "saving", text: "저장 중..." });
    const res = await fetch("/api/admin/posts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, tags, updated: isNew ? undefined : today() }),
    });
    const json = await res.json();
    if (!res.ok) return setStatus({ kind: "error", text: json.error ?? "저장 실패" });
    setSlugTouched(true);
    setStatus({
      kind: "ok",
      text: json.mode === "github" ? `GitHub에 커밋했어요. 배포가 끝나면(1~2분) 반영됩니다. ${json.commitUrl}` : `저장했어요: ${json.file}`,
    });
  }

  async function remove() {
    if (!confirm(`'${f.title}' 글을 삭제할까요? 되돌릴 수 없어요.`)) return;
    const res = await fetch(`/api/admin/posts?slug=${encodeURIComponent(f.slug)}`, { method: "DELETE" });
    if (res.ok) router.push("/admin");
    else setStatus({ kind: "error", text: "삭제 실패" });
  }

  function autoFix() {
    const { result, changes } = seoAutoFix({ title: f.title, description: f.description, content: f.content, cover: f.cover });
    setF((p) => ({ ...p, ...result, cover: result.cover ?? "" }));
    setStatus({ kind: "ok", text: changes.length ? `자동 보정: ${changes.join(", ")}` : "자동으로 고칠 것이 없어요. 남은 항목은 직접 손봐 주세요." });
  }

  const input = "w-full rounded-xl border border-border bg-card px-3 py-2 text-sm outline-none focus:border-primary";

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="font-display text-2xl">{isNew ? "새 글" : "글 수정"}</h1>
          <Link href="/admin" className="text-sm text-muted hover:text-primary">← 목록</Link>
        </div>
        <input className={`${input} text-lg font-bold`} placeholder="제목" value={f.title} onChange={(e) => { set("title", e.target.value); if (!slugTouched) set("slug", slugify(e.target.value)); }} />
        <div className="grid sm:grid-cols-2 gap-3">
          <label className="text-sm">슬러그 (URL)
            <input className={input} value={f.slug} disabled={!isNew} onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }} />
          </label>
          <label className="text-sm">날짜
            <input className={input} type="date" value={f.date} onChange={(e) => set("date", e.target.value)} />
          </label>
          <label className="text-sm">카테고리
            <select className={input} value={f.category} onChange={(e) => set("category", e.target.value)}>
              {site.categories.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="text-sm">태그 (쉼표로 구분)
            <input className={input} value={f.tags} onChange={(e) => set("tags", e.target.value)} placeholder="Next.js, LLM, 게임기획" />
          </label>
          <label className="text-sm">커버 이미지 URL (선택)
            <input className={input} value={f.cover} onChange={(e) => set("cover", e.target.value)} placeholder="https://..." />
          </label>
          <label className="text-sm">프로젝트 링크 (선택)
            <input className={input} value={f.project} onChange={(e) => set("project", e.target.value)} placeholder="https://github.com/..." />
          </label>
        </div>
        <label className="block text-sm">메타 설명 (검색 결과에 보이는 요약)
          <textarea className={input} rows={2} value={f.description} onChange={(e) => set("description", e.target.value)} />
        </label>
        <div className="flex items-center gap-2 text-sm">
          <button type="button" onClick={() => setTab("edit")} className={`rounded-full px-3 py-1 ${tab === "edit" ? "bg-primary text-white" : "border border-border"}`}>편집</button>
          <button type="button" onClick={() => setTab("preview")} className={`rounded-full px-3 py-1 ${tab === "preview" ? "bg-primary text-white" : "border border-border"}`}>미리보기</button>
          {!f.content && <button type="button" onClick={() => set("content", TEMPLATE)} className="ml-auto text-primary hover:underline">글 템플릿 넣기</button>}
        </div>
        {tab === "edit" ? (
          <textarea className={`${input} font-mono min-h-[60vh]`} value={f.content} onChange={(e) => set("content", e.target.value)} placeholder="마크다운으로 작성하세요" />
        ) : (
          <div className="prose rounded-xl border border-border bg-card p-5 min-h-[60vh]"><Markdown content={f.content} /></div>
        )}
      </div>
      <aside className="space-y-4 lg:sticky lg:top-24 self-start">
        <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={f.draft} onChange={(e) => set("draft", e.target.checked)} /> 초안 (공개 안 함)
          </label>
          <button type="button" onClick={save} disabled={status.kind === "saving"} className="w-full rounded-xl bg-primary px-4 py-2 text-white font-medium disabled:opacity-60">
            {status.kind === "saving" ? "저장 중..." : "저장"}
          </button>
          {!isNew && <button type="button" onClick={remove} className="w-full rounded-xl border border-red-300 px-4 py-2 text-sm text-red-600">삭제</button>}
          {status.text && <p className={`text-xs break-all ${status.kind === "error" ? "text-red-600" : "text-muted"}`}>{status.text}</p>}
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-lg">SEO 체크 <span className={score >= 80 ? "text-primary" : score >= 50 ? "text-accent" : "text-red-600"}>{score}점</span></p>
            <button type="button" onClick={autoFix} className="rounded-full border border-primary px-3 py-1 text-xs text-primary hover:bg-primary-soft">자동 보정</button>
          </div>
          <p className="mt-1 text-xs text-muted">제목·이미지·소제목 구조만 고치고 문장은 건드리지 않아요.</p>
          <ul className="mt-2 space-y-1.5 text-xs">
            {checks.map((c) => (
              <li key={c.message} className="flex gap-1.5">
                <span aria-hidden="true">{c.level === "pass" ? "✅" : c.level === "warn" ? "⚠️" : "❌"}</span>
                <span className={c.level === "pass" ? "text-muted" : ""}>{c.message}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
