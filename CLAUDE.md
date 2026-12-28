# David's Tech Blog

AI로 만든 것은 무엇이든 올리고(지금은 웹 게임), 만든 과정을 카드뉴스와 글로 기록하는 기술 블로그. Next.js 16 (App Router, Cache Components) + 마크다운 파일 + Vercel. 옛 이름은 "거북왕의 껍질깨기 기록"이고, 거북왕은 마스코트 이름으로 남아 있다.

## 구조

- `content/posts/*.md` — 글. 파일명 = slug. frontmatter 스키마는 `lib/posts.ts`의 `PostMeta`. `cards:`가 있으면 카드 글이다(본문 위에 넘겨 보는 카드가 붙는다).
- `lib/site.ts` — 블로그 이름, 소개, 카테고리 목록, 프로필 링크(LinkedIn, GitHub). 브랜딩 바꿀 때 여기만. 주소가 비어 있는 링크는 화면에 나오지 않는다.
- `lib/games.ts` — 플레이 페이지에 올리는 게임 목록. 빌드 파일은 `public/games/<slug>/`에 있고 `scripts/sync-game.mjs`로 복사한다.
- `app/play/*` — 게임 목록과 게임 페이지. 넓은 화면은 휴대폰 틀 안의 iframe, 휴대폰은 전체 화면 링크.
- `components/CardDeck.tsx`, `components/DeckNav.tsx` — 카드 덱. 카드 안의 크기는 전부 `cqw`(카드 폭의 1%)라서 같은 마크업이 화면에서는 4:5 카드, 내보내면 1080×1350 이미지가 된다. 스타일은 `app/globals.css`의 "Card-news deck" 아래.
- `scripts/export-cards.mjs` — 카드 글의 카드를 그림으로 저장한다. `public/media/cards/<slug>/NN.jpg`(480×600)는 홈 첫 화면의 카드 부채가 쓰고, `exports/<slug>/01.png…`(1080×1350)는 필요할 때 쓰는 큰 그림이다. 카드 글을 고치면 다시 돌린다.
- `lib/profile.ts`, `components/Avatar.tsx` — 글쓴이 사진. `public/photos/profile.jpg`(또는 .jpeg/.png/.webp)가 있으면 홈 첫 화면, 소개, 글 아래 글쓴이 상자에 뜨고, 없으면 아무것도 그리지 않는다.
- 운영 주소는 https://davids-tech-blog.vercel.app 이다(2026-12-26에 `shell-breaking-log.vercel.app`에서 옮김). `lib/site.ts`의 `PRODUCTION_URL`이 운영 빌드의 canonical·사이트맵 주소가 되고, 옛 주소는 `next.config.ts`의 `redirects()`가 같은 경로의 새 주소로 영구 이동시킨다. 주소를 또 바꾸면 이 두 곳을 같이 고치고, 옛 도메인은 Vercel 프로젝트에서 떼지 않는다(떼면 옛 링크가 끊긴다).
- `lib/seo.ts`의 `pageMeta()` — 페이지마다 canonical·OG를 통째로 만든다. 공유 이미지는 `image`로 주고, 안 주면 사이트 기본 그림(`/opengraph-image`)이 들어간다. 글은 자기 `opengraph-image`를 쓴다.
- `next.config.ts` — `/games/*` 원본 파일은 `X-Robots-Tag: noindex`. 검색에는 `/play/<게임>` 페이지가 잡혀야 한다.
- `components/Follow.tsx`, `components/FollowForm.tsx` — 팔로우 단추(홈 첫 화면, 글 아래 글쓴이 상자, 소개 맨 아래, 바닥글 링크). 누르면 이메일 칸이 나오고, 주소는 이 사이트에 저장하지 않고 follow.it(무료 Basic)으로 바로 보낸다. follow.it이 `/feed.xml`을 5~6시간마다 확인해 새 글 메일을 보낸다. 보낼 주소는 `lib/site.ts`의 `follow.action`이고, 비우면 단추가 전부 사라진다. 돈이 드는 요금제로 올리지 않는다.
- 검색 노출 규칙: 글이 1편뿐인 태그 페이지는 noindex이고 사이트맵에서 뺀다(2편이 되면 자동으로 들어간다). 홈 제목은 `site.homeTitle`, 소개 제목은 이름(David Go, 고평강)을 앞에 둔다. 홈의 카드 부채는 가운데 장만 먼저 받는다.
- `scripts/indexnow.mjs` — 바뀐 주소를 IndexNow(빙, 네이버 등)에 알리고, 구글이 운영하는 WebSub 허브에 `/feed.xml`이 바뀌었다고 알린다. `.github/workflows/indexnow.yml`이 `content/posts`가 바뀐 push마다 배포를 기다렸다가 자동으로 돌리므로 손으로 돌릴 일은 없다(전체를 다시 보내려면 GitHub Actions에서 수동 실행). 키는 `lib/site.ts`의 `indexNowKey`와 `public/<키>.txt`에 같은 값으로 있다. 구글은 일반 글의 색인을 요청하는 API가 없어서 사이트맵과 피드를 스스로 읽어 간다(서치 콘솔의 "색인 생성 요청"은 손으로만 되고 하루 할당량이 있다).
- 검색엔진 등록(2026-12-26): 구글 서치 콘솔은 `public/google6c194b0bd9c08439.html` 파일로, 네이버 서치어드바이저는 `lib/site.ts`의 `verification.naver` 메타 태그로 소유 확인을 받았고, 둘 다 `sitemap.xml`을 제출했다. 이 파일과 값을 지우면 소유 확인이 풀린다. 주소를 옮기면 두 곳에 새로 등록해야 한다.
- `scripts/make-hero-strip.mjs` — 홈에서 걸어가는 용사 띠(`public/media/heroes.png`)를 게임 스프라이트로 다시 그린다. 게임 개발 서버(`http://localhost:3000`)가 떠 있어야 한다.
- `components/Mascot.tsx` — 마스코트 SVG. 지금은 소개 페이지와 404에서만 쓴다.
- `app/admin/*`, `app/api/admin/*`, `proxy.ts` — 비밀번호 보호 글쓰기 UI. 세션은 `lib/session.ts`.
- 방문 통계(2026-12-28): 바깥 서비스 없이 직접 모은다. `components/Pulse.tsx`(모든 페이지에 붙는 추적기) → `app/api/pulse/route.ts`(수집, 항상 204) → Postgres 표 `pulse_events` → `/admin/analytics`(나만 보는 대시보드, `app/admin/analytics/page.tsx`).
  - 저장소는 `lib/analytics/db.ts`가 고른다. 운영은 Vercel에 연결한 Neon Postgres(`DATABASE_URL`), 로컬은 `ANALYTICS_LOCAL_DB=<폴더>`를 주면 PGlite(프로세스 안 Postgres). 둘 다 없으면 아무것도 저장하지 않고 대시보드가 연결 방법을 안내한다. 표는 첫 요청 때 스스로 만든다.
  - 검증과 분류는 `lib/analytics/collect.ts`(순수 함수), 집계 SQL은 `lib/analytics/queries.ts`, 화면 조각은 `components/analytics/*`, 스타일은 `app/globals.css`의 "Analytics dashboard" 아래. 날짜는 전부 한국 시간으로 자른다.
  - 지키는 것: IP 주소와 쿠키는 저장하지 않는다(방문자는 `localStorage`의 무작위 번호 `pulse.v`). 추적 거부(DNT, GPC)면 브라우저에 아무것도 남기지 않는다. 검색 로봇은 뺀다. 관리자 쿠키가 있는 요청은 서버가 버리고, `/admin`을 연 브라우저는 `pulse.off`가 켜져 아예 보내지 않는다(내 방문 제외). 세션 리플레이처럼 화면이나 입력 내용을 담는 기능은 넣지 않는다.
  - 바닥글의 "통계" 링크(`components/OwnerLink.tsx`)는 `/admin`을 연 적 있는 브라우저(`pulse.off`)에서만 보인다. 편의용일 뿐이고 잠금은 비밀번호가 한다.
  - 새 이벤트를 세고 싶으면 요소에 `data-pulse="이름"`(누름) 또는 폼에 `data-pulse-submit="이름"`(보냄)을 붙이고 `app/admin/analytics/page.tsx`의 `TAP_NAMES`에 한글 이름을 더한다.
  - 지나간 페이지는 Next가 숨긴 채 문서에 남겨 두므로(Activity), 추적기에서 DOM을 찾을 때는 화면에 놓인 것만 고른다.
  - 테스트는 `npm test`(`tests/analytics.test.ts`, 메모리 PGlite). 가짜 방문 기록은 `ANALYTICS_LOCAL_DB=.data/pulse node scripts/seed-analytics.ts`로 넣는다(로컬 전용, 서버를 끄고 실행. 서버와 동시에 같은 폴더를 열면 DB가 깨진다).
- `lib/storage.ts` — 저장 위치. `GITHUB_TOKEN`+`GITHUB_REPO`가 있으면 GitHub 커밋, 없으면 로컬 파일.
- `lib/seo.ts` — 페이지별 canonical/OG/Twitter 메타 헬퍼(`pageMeta`)와 저자 `@id`. 새 페이지는 이걸로 메타를 만든다.
- `lib/seo-check.ts` — 에디터 SEO 패널과 `scripts/seo-check.ts` CLI가 공유하는 검사 규칙.
- `.claude/skills/seo-polish/SKILL.md` — 사용자가 쓴 글의 제목·설명·소제목·이미지 배치·링크만 SEO에 맞게 다듬는 절차.

## 글쓰기 원칙

글은 사용자를 인터뷰해서 쓴다(2026-12-26부터). Claude는 글을 쓰기 전에 먼저 질문하고(무엇을 왜 만들었는지, 어디서 막혔는지, 무엇을 배웠는지, 누구에게 말하고 싶은지), 받은 답을 바탕으로 초안을 쓴다. 답에 없는 경험이나 의견은 지어내지 않는다. 이미 올라간 글의 본문은 사용자가 고쳐 달라고 한 부분만 고친다. SEO 포장(제목, 메타 설명, 소제목 구조, 이미지 alt/배치, 내부·외부 링크, 태그)은 `/seo-polish <slug>`를 따른다.

글쓴이 소개는 "AI 서비스·사업, 전략 기획 지망생"이다(예전의 "게임 기획자 지망생"은 쓰지 않는다).

기록: `buljang-defense-making`은 처음에 Claude가 인터뷰 없이 쓴 초안이었고, 2026-12-26에 사용자 인터뷰(만든 이유, 대상, 핵심 결정, 막힌 지점, 수익화를 접은 이유, 남은 질문) 답으로 다시 썼다.

카드 글을 쓸 때 지킬 것:

- 실제로 있었던 일과 확인한 숫자만 쓴다. AI가 한 일과 사람이 한 일을 나눠 적는다.
- 카드마다 `why`에 그 그림을 왜 그 자리에 두는지 적는다(화면에는 나오지 않는다).
- 그림은 직접 만든 게임의 실제 화면만 쓴다. 남의 사진·로고를 쓰면 출처를 적는다. 실사처럼 보이는 AI 이미지는 쓰지 않는다.
- 인스타그램에는 올리지 않는다(2026-12-26 사용자 결정). 카드는 블로그 글 안에서만 쓴다.
- 올리는 게임에는 광고와 결제를 넣지 않는다(비영리라서 등급분류 없이 공개한 것이다).

## 명령

```bash
npm run dev                      # http://localhost:3000, 관리자 /admin
npm run build && npm start       # 프로덕션 확인
npm run lint
npm test                         # 방문 통계 수집·집계 테스트
ANALYTICS_LOCAL_DB=.data/pulse npm run dev   # 로컬 DB로 방문 통계 대시보드 확인 (/admin/analytics)
node scripts/seo-check.ts [slug] # 글 SEO 검사 (FAIL 있으면 exit 1)
node scripts/export-cards.mjs <slug> [주소]            # 카드를 exports/<slug>/ 에 PNG로 저장 (사이트가 떠 있어야 함)
node scripts/sync-game.mjs <slug> <게임 dist 폴더>      # 게임 빌드를 public/games/<slug>/ 로 복사
```

## 규칙

- 공개 페이지는 전부 정적 생성. 요청 시점 API(cookies, searchParams)는 `Suspense` 안에서만.
- 글 본문에 H1 금지, `##`부터. 첫 문단은 결론 요약.
- 카테고리는 `lib/site.ts`의 다섯 개만. 새 카테고리는 거기에 먼저 추가.
- 환경 변수는 `.env.example` 참고. `.env.local`은 커밋하지 않는다.
- 디자인: 흰 바탕에 검정 글자, 포인트 색은 파랑 하나(`--primary`), 노랑은 형광펜 표시에만. 글꼴은 Pretendard(본문·제목)와 Geist Mono(날짜·숫자·코드). 색과 글꼴은 `app/globals.css` 맨 위에서만 바꾼다.
- 단추는 `.btn`(채움)과 `.btn--line`(테두리) 둘만 쓴다. 아이콘은 `components/Icons.tsx`의 선 아이콘만 쓰고 이모지로 대신하지 않는다.
- 모션은 `app/globals.css`의 "Motion" 아래에 모여 있다. 원칙: 움직임이 없어도 완성된 화면이어야 하고(애니메이션 미지원·"동작 줄이기"에서는 규칙 자체가 적용되지 않는다), 감속 곡선은 `--ease-out` 하나만 쓴다.
  - 페이지 전환: `app/template.tsx`의 `<ViewTransition>`(React 19.3). 표지 → 게임 화면, 목록 제목 → 글 제목은 같은 `name`으로 이어진다. 한 화면에 같은 `name`이 둘 있으면 React가 오류를 낸다.
  - 스크롤 연동(CSS `animation-timeline`): 글 목록 줄(`.reveal`), 표지 열림(`.cover-reveal`), 읽기 진행 막대(`.read-progress`), 카드 안의 글·그림 시차.
  - 홈 시작 장면(`app/globals.css`의 "Opening"): 검은 막에 블로그 이름이 올라왔다 걷힘(`components/Intro.tsx`) → 제목 낱말이 차례로 내려앉고(`.punch`), 가운데 낱말이 굴러 멈추고(`.roll`), 마지막 줄에 형광펜이 그어짐(`.sweep`) → 카드 부채가 펼쳐짐(`.fan`, 마우스 기울임은 `components/Tilt.tsx`) → 용사들이 걸어감(`components/Parade.tsx`).
  - 막은 한 번 방문에 한 번만 나온다. `app/layout.tsx`의 짧은 스크립트가 홈 첫 진입일 때만 `<html data-intro="play">`를 붙이고 `sessionStorage`에 표시를 남긴다. 막이 있는 동안 뒤 장면은 `--intro-delay`만큼 늦게 시작한다.
  - 카드 덱 첫 기울임(`deck__track--hint`), 숫자 세기(`components/CountUp.tsx`), 표지 영상(`components/LoopVideo.tsx`).
  - 표지 영상은 `public/media/<slug>-loop.mp4`. 소리 없이, 표지와 같은 비율로, 1MB 안쪽으로 만든다. 화면에 보일 때만 내려받고 재생한다.
  - 카드 이미지를 뽑을 때(`.export-cards`)는 모든 애니메이션이 꺼진다. 새 모션을 넣으면 내보낸 카드가 멈춘 상태인지 확인한다.
- 개발 서버가 켜진 채로 `globals.css`를 스크립트로 덮어쓰면 옛 스타일이 그대로 나올 때가 있다. 파일을 한 번 더 저장하면 풀린다.
