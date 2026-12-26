# David's Tech Blog

AI로 만든 것은 무엇이든 올리고(지금은 웹 게임), 만든 과정을 카드뉴스와 글로 기록하는 기술 블로그. Next.js 16 + 마크다운 + Vercel.

- `/` 소개, 지금 할 수 있는 게임, 글 목록
- `/play`, `/play/<게임>` 브라우저에서 바로 하는 게임 (광고·결제 없음)
- `/posts/<slug>` 글. 카드 글은 본문 위에 넘겨 보는 카드가 붙는다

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

## 카드 글

frontmatter에 `cards:`를 넣으면 카드 글이 된다. 카드 한 장은 이렇게 쓴다(전체 예시는 `content/posts/buljang-defense-making.md`).

```yaml
cards:
  - layout: cover        # cover | shot | wide | text | list | stat | end
    title: "첫 줄\n둘째 줄"   # \n 으로 줄을 직접 나눈다. **이렇게** 감싸면 형광펜 표시
    body: 제목 아래 한두 문장
    image: /cards/<slug>/그림.png   # public/ 아래 경로
    alt: 그림 설명
    note: 출처나 단서 (작은 글씨)
    why: 이 그림을 왜 이 자리에 두는지 (화면에는 안 나옴)
```

| layout | 모양 |
| --- | --- |
| `cover` | 검은 바탕, 큰 제목, 아래쪽에 그림 |
| `shot` | 제목 아래에 휴대폰 화면 캡처 |
| `wide` | 제목 아래에 가로로 꽉 찬 그림 |
| `text` | 제목과 문단 |
| `list` | `items`의 `label`/`text`를 표로 |
| `stat` | `items`의 `text`(숫자)를 크게, `label`을 작게 |
| `end` | 파란 바탕, `href`로 가는 단추(`cta`) |

카드를 이미지로 뽑으려면(홈 카드 부채용 작은 그림 포함) 사이트를 띄운 채로:

```bash
node scripts/export-cards.mjs <slug>     # exports/<slug>/01.png ...  + 홈 카드 부채용 public/media/cards/<slug>/NN.jpg
```

올리는 일은 직접 하거나 공식 API로만 한다.

## 게임 올리기

1. 게임을 빌드한다(상대 경로로 열리는 정적 파일이어야 한다. Vite라면 `base: './'`).
2. `node scripts/sync-game.mjs <slug> <dist 폴더>` 로 `public/games/<slug>/`에 복사한다.
3. `lib/games.ts`에 제목, 소개, 표지 그림, 하는 법을 적는다.
4. (선택) 표지에서 돌릴 짧은 플레이 영상을 `public/media/<slug>-loop.mp4`로 넣고 `clip`에 경로를 적는다. 소리 없이, 표지와 같은 비율, 1MB 안쪽.

불장 디펜스를 고쳤을 때: `node scripts/sync-game.mjs buljang-defense ../buljang-defense/dist`

## 프로필 링크

LinkedIn 주소는 `lib/site.ts`의 `linkedin` 기본값에 넣거나 환경 변수 `NEXT_PUBLIC_AUTHOR_LINKEDIN`으로 준다. 비어 있으면 링크가 나오지 않는다.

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
