# 거북왕의 껍질깨기 기록

게임·기획을 좋아하는 AI 입문자의 기술 블로그. Next.js 16 + 마크다운 + Vercel.

## 로컬 실행

```bash
npm install
cp .env.example .env.local   # ADMIN_PASSWORD, SESSION_SECRET 채우기
npm run dev                  # http://localhost:3000 , 글쓰기: /admin
```

## 글 쓰기

1. `/admin` 로그인 → 새 글 쓰기 → 저장. 로컬에서는 `content/posts/<slug>.md` 파일로 저장됩니다.
2. 배포 환경에서는 `GITHUB_TOKEN`/`GITHUB_REPO`가 설정돼 있으면 저장 = GitHub 커밋이고, Vercel이 자동 재배포합니다(1~2분).
3. 에디터 오른쪽 SEO 패널의 **자동 보정**은 제목 공백, 본문 H1, 제목 계층, 이미지 alt/배치, 빈 메타 설명만 고칩니다. 문장은 건드리지 않습니다.

마크다운 파일을 직접 써도 됩니다. frontmatter:

```yaml
---
title: 제목 (10~60자)
description: 검색 결과에 보일 요약 (50~160자)
date: "2026-10-16"
tags: [Next.js, SEO]
category: AI | 게임 | 기획 | 개발 | 회고
cover: https://...   # 선택
project: https://... # 선택
draft: true          # 선택, 공개 안 함
---
```

## SEO 검사 / 보정

```bash
npm run seo                       # 모든 글 검사
node scripts/seo-check.ts <slug>  # 한 글 검사
node scripts/seo-check.ts <slug> --fix   # 기계적 보정 적용
```

Claude Code에서는 `/seo-polish <slug>` 로 제목·메타 설명·소제목·링크·이미지 배치까지 다듬을 수 있습니다(본문 문장은 유지).

## 배포 (Vercel)

1. GitHub에 push.
2. Vercel에서 저장소 Import → 환경 변수 입력 (`.env.example` 참고). `NEXT_PUBLIC_SITE_URL`은 실제 배포 주소.
3. Google Search Console에 도메인 등록 → HTML 태그 값을 `GOOGLE_SITE_VERIFICATION`에 넣고 재배포 → `sitemap.xml` 제출.

## 자동으로 생성되는 것

`/sitemap.xml`, `/robots.txt`, `/feed.xml`, 글마다 `/posts/<slug>/opengraph-image`, JSON-LD(WebSite, BlogPosting, BreadcrumbList, ProfilePage).
