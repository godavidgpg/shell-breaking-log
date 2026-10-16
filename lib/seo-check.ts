/**
 * Pure SEO checks for one post, shared by the editor (browser) and scripts/seo-check.ts (CLI).
 * Rules follow the claude-seo content/geo skills: answer-first opening, question headings,
 * heading hierarchy, internal links, source citations, and sane title/description lengths.
 */
export type SeoInput = {
  title: string;
  description: string;
  content: string;
  tags: string[];
};

export type SeoResult = { level: "pass" | "warn" | "fail"; message: string };

const strip = (s: string) => s.replace(/\s+/g, "");

export function seoCheck(p: SeoInput): SeoResult[] {
  const r: SeoResult[] = [];
  const body = p.content.replace(/```[\s\S]*?```/g, "");
  const chars = strip(body).length;
  const headings = [...body.matchAll(/^(#{1,6})\s+(.+)$/gm)].map((m) => ({ level: m[1].length, text: m[2] }));
  const h2 = headings.filter((h) => h.level === 2);
  const firstParagraph =
    body
      .trim()
      .split(/\n\s*\n/)
      .find((b) => b.trim() && !/^#|^!\[|^>|^```|^\|/.test(b.trim())) ?? "";

  const push = (ok: boolean, msg: string, warnOnly = false) =>
    r.push({ level: ok ? "pass" : warnOnly ? "warn" : "fail", message: msg });

  push(p.title.length >= 10 && p.title.length <= 60, `제목 길이 ${p.title.length}자 (권장 10~60자)`);
  push(p.description.length >= 50 && p.description.length <= 160, `메타 설명 ${p.description.length}자 (권장 50~160자)`);
  push(p.tags.length >= 1 && p.tags.length <= 6, `태그 ${p.tags.length}개 (권장 1~6개)`, true);
  push(chars >= 1500, `본문 ${chars}자 (주제를 충분히 다루려면 1,500자 이상 권장)`, true);
  push(headings.every((h) => h.level !== 1), "본문에 H1(#) 없음 (제목이 H1이므로 ## 부터 시작)");
  push(h2.length >= 2, `H2 섹션 ${h2.length}개 (2개 이상 권장)`);
  push(
    headings.every((h, i) => i === 0 || h.level <= headings[i - 1].level + 1),
    "제목 계층을 건너뛰지 않음 (## 다음에 바로 #### 금지)",
  );
  push(h2.some((h) => /[?？]|어떻게|왜|무엇|뭐|방법/.test(h.text)), "질문형 소제목 1개 이상 (AI 검색 인용에 유리)", true);
  const fp = strip(firstParagraph).length;
  push(fp >= 80 && fp <= 400, `첫 문단 ${fp}자: 결론부터 요약 (80~400자 권장, AI 인용 블록)`, true);
  push(/\]\(\/posts\/|\]\(\/tags\/|\]\(\/category\//.test(body), "내부 링크 1개 이상 (관련 글/태그로 연결)", true);
  push(/\]\(https?:\/\//.test(body), "외부 출처 링크 1개 이상 (공식 문서·논문 등)", true);
  const imgs = [...body.matchAll(/!\[([^\]]*)\]\(/g)];
  push(imgs.every((m) => m[1].trim().length > 0), `이미지 alt 텍스트 누락 없음 (이미지 ${imgs.length}개)`);
  return r;
}

export function seoScore(results: SeoResult[]): number {
  const pts: number[] = results.map((x) => (x.level === "pass" ? 1 : x.level === "warn" ? 0.5 : 0));
  return Math.round((pts.reduce((a, b) => a + b, 0) / results.length) * 100);
}

export type FixInput = { title: string; description: string; content: string; cover?: string };

/**
 * Deterministic SEO fixes that never touch the author's sentences:
 * heading levels, image alt/placement, empty description, whitespace.
 * Title wording is left to the author (or the seo-polish skill).
 */
export function seoAutoFix(p: FixInput): { result: FixInput; changes: string[] } {
  const changes: string[] = [];
  const title = p.title.replace(/\s+/g, " ").trim();
  let description = p.description.replace(/\s+/g, " ").trim();
  let cover = p.cover?.trim() || undefined;
  let lines = p.content.replace(/\r\n/g, "\n").split("\n").map((l) => l.replace(/[ \t]+$/, ""));
  if (title !== p.title) changes.push("제목 앞뒤 공백 정리");

  // headings: no H1 in body, no skipped levels (code fences are left alone)
  let inFence = false;
  let prev = 1;
  let shifted = false;
  let normalized = false;
  const hasH1 = lines.some((l) => {
    if (/^```/.test(l)) inFence = !inFence;
    return !inFence && /^#\s/.test(l);
  });
  inFence = false;
  lines = lines.map((l) => {
    if (/^```/.test(l)) inFence = !inFence;
    if (inFence) return l;
    const m = l.match(/^(#{1,6})\s+(.*)$/);
    if (!m) return l;
    let level = m[1].length;
    if (hasH1) { level = Math.min(6, level + 1); shifted = true; }
    if (level > prev + 1) { level = prev + 1; normalized = true; }
    prev = level;
    return `${"#".repeat(level)} ${m[2]}`;
  });
  if (shifted) changes.push("본문 H1을 H2로 내림 (하위 제목도 한 단계씩)");
  if (normalized) changes.push("건너뛴 제목 계층을 바로잡음");

  // images: alt text, and the first image should not come before the summary paragraph
  let altFilled = 0;
  lines = lines.map((l) =>
    l.replace(/!\[\s*\]\(([^)]+)\)/g, (_m, src) => { altFilled++; return `![${title}](${src})`; }),
  );
  if (altFilled) changes.push(`alt 없는 이미지 ${altFilled}개에 제목을 alt로 넣음`);
  const firstContent = lines.findIndex((l) => l.trim() !== "");
  const lead = firstContent >= 0 ? lines[firstContent] : "";
  const leadImg = lead.match(/^!\[[^\]]*\]\(([^)]+)\)\s*$/);
  if (leadImg) {
    lines.splice(firstContent, 1);
    if (!cover) { cover = leadImg[1]; changes.push("맨 앞 이미지를 커버 이미지로 옮김"); }
    else {
      const paraEnd = lines.findIndex((l, i) => i > firstContent && l.trim() === "");
      lines.splice(paraEnd < 0 ? lines.length : paraEnd, 0, "", lead);
      changes.push("맨 앞 이미지를 첫 문단(요약) 뒤로 옮김");
    }
  }

  const content = lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  if (content.trim() !== p.content.replace(/\r\n/g, "\n").trim() && !changes.some((c) => /이미지|H1|계층/.test(c))) changes.push("공백/빈 줄 정리");

  if (!description) {
    const para = content.split(/\n\s*\n/).find((b) => b.trim() && !/^#|^!\[|^>|^```|^\|/.test(b.trim())) ?? "";
    const plain = para.replace(/[*_`>#]|\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\s+/g, " ").trim();
    if (plain) {
      description = plain.length > 150 ? plain.slice(0, 150).replace(/\s+\S*$/, "") + "…" : plain;
      changes.push("비어 있던 메타 설명을 첫 문단으로 채움");
    }
  }
  return { result: { title, description, content, cover }, changes };
}
