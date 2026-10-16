# 거북왕의 껍질깨기 기록

게임·기획을 좋아하는 AI 입문자 "거북왕"의 기술 블로그. Next.js 16 (App Router, Cache Components) + 마크다운 파일 + Vercel.

## 구조

- `content/posts/*.md` — 글. 파일명 = slug. frontmatter 스키마는 `lib/posts.ts`의 `PostMeta`.
- `lib/site.ts` — 블로그 이름, 소개, 카테고리 목록. 브랜딩 바꿀 때 여기만.
- `components/Mascot.tsx` — 마스코트 SVG. 브라우저와 OG 이미지(satori)에서 같이 쓰므로 기본 도형만 사용.
- `app/admin/*`, `app/api/admin/*`, `proxy.ts` — 비밀번호 보호 글쓰기 UI. 세션은 `lib/session.ts`.
- `lib/storage.ts` — 저장 위치. `GITHUB_TOKEN`+`GITHUB_REPO`가 있으면 GitHub 커밋, 없으면 로컬 파일.
- `lib/seo.ts` — 페이지별 canonical/OG/Twitter 메타 헬퍼(`pageMeta`)와 저자 `@id`. 새 페이지는 이걸로 메타를 만든다.
- `lib/seo-check.ts` — 에디터 SEO 패널과 `scripts/seo-check.ts` CLI가 공유하는 검사 규칙.
- `.claude/skills/write-post/SKILL.md` — 프로젝트를 읽고 글을 자동 작성하는 절차. 글 생성 요청은 이 스킬을 따른다.

## 명령

```bash
npm run dev                      # http://localhost:3000, 관리자 /admin
npm run build && npm start       # 프로덕션 확인
npm run lint
node scripts/seo-check.ts [slug] # 글 SEO 검사 (FAIL 있으면 exit 1)
```

## 규칙

- 공개 페이지는 전부 정적 생성. 요청 시점 API(cookies, searchParams)는 `Suspense` 안에서만.
- 글 본문에 H1 금지, `##`부터. 첫 문단은 결론 요약.
- 카테고리는 `lib/site.ts`의 다섯 개만. 새 카테고리는 거기에 먼저 추가.
- 환경 변수는 `.env.example` 참고. `.env.local`은 커밋하지 않는다.
