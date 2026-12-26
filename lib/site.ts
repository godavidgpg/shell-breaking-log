/** The live address. Every production build uses it for canonical links, the sitemap and share pictures. */
export const PRODUCTION_URL = "https://davids-tech-blog.vercel.app";
const isLocal = (u?: string) => !u || /\/\/(localhost|127\.0\.0\.1)/.test(u);

function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  if (process.env.NODE_ENV !== "production") return fromEnv ?? "http://localhost:3000";
  // A localhost value copied from .env.example into the host's settings must not win in production.
  return isLocal(fromEnv) ? PRODUCTION_URL : fromEnv!;
}

const AUTHOR_NAME = process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "David Go";
const AUTHOR_NAME_KO = "고평강";

export const site = {
  name: "David's Tech Blog",
  tagline: "AI로 만든 것은 바로 써 보고, 만든 과정은 카드로 넘겨 보는 블로그",
  /** The home page's <title>: the name plus what the blog is, for search results. */
  homeTitle: "David's Tech Blog | AI로 만들고, 만든 과정을 기록합니다",
  description:
    "AI 서비스·사업, 전략 기획을 준비하는 David Go(고평강)가 AI로 만든 것은 무엇이든 올리고, 만들면서 막힌 지점과 배운 점을 카드뉴스와 글로 기록하는 기술 블로그입니다.",
  // A real NEXT_PUBLIC_SITE_URL wins; otherwise PRODUCTION_URL. Dev stays on localhost.
  url: siteUrl().replace(/\/$/, ""),
  locale: "ko_KR",
  author: {
    /** Used inside sentences, titles and structured data. */
    name: AUTHOR_NAME,
    nameKo: AUTHOR_NAME_KO,
    /** Shown wherever the author is named on the page: byline, author box, about, footer. */
    fullName: `${AUTHOR_NAME} / ${AUTHOR_NAME_KO}`,
    /** The mascot's name, and the nickname the older posts were written under. */
    nickname: "거북왕",
    bio: "AI 서비스·사업, 전략 기획 지망생. 만들고 싶은 것을 AI와 같이 직접 만들어 보고, 그 과정을 숨김없이 적습니다.",
    github: process.env.NEXT_PUBLIC_AUTHOR_GITHUB ?? "https://github.com/godavidgpg",
    /** Full LinkedIn profile URL. Empty = the link is not rendered anywhere. */
    linkedin: process.env.NEXT_PUBLIC_AUTHOR_LINKEDIN ?? "https://www.linkedin.com/in/david-gopyunggang/",
  },
  /**
   * Ownership codes the search consoles hand out (the content of their verification meta tag). They are public by nature.
   * Empty = the tag is not rendered. google can also come from GOOGLE_SITE_VERIFICATION.
   */
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION ?? "",
    naver: "dcfb7d172ffa0c9d2ccb0254443ce16c174c0ab5",
  },
  /**
   * Email follow ("팔로우"). The reader's address is posted straight to the mail service, which sends a mail for each new
   * item in /feed.xml; this site stores nothing. `action` is the form address the service gives: for follow.it (free Basic plan)
   * it comes from the feed's follow-form page, and it names the feed, it is not a secret. Empty = no follow button anywhere.
   */
  follow: {
    action:
      process.env.NEXT_PUBLIC_FOLLOW_ACTION ??
      "https://api.follow.it/subscription-form/j1.eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIiwia2lkIjoiazEifQ..CGIEGEgVV8DehNry.2Vqhrhc6hjfWBagpH9mtHWGl7PnDbhS0PPvjJM1TnEEkkp22xiy_DpZyeqf1eyJcGMC_BANblPbNKWmV.VMxxjASuSE5OE0ju6PAdRQ/8",
    /** Name of the email field the service expects. */
    field: "email",
    /** Shown in the note under the field, so readers know who mails them. */
    service: "follow.it",
  },
  /** IndexNow key. The same text is served at /<key>.txt, which is how Bing and Naver know the submitter owns the site. */
  indexNowKey: "b912de1bc3896aad851f740f10034226",
  /** Optional custom mascot picture (e.g. "/mascot.png" placed in public/). Empty = built-in SVG turtle king. */
  mascotImage: process.env.NEXT_PUBLIC_MASCOT_URL ?? "",
  categories: ["AI", "게임", "기획", "개발", "회고"] as const,
};

export type Category = (typeof site.categories)[number];

/** Profile links that exist, in display order. Used by the footer, sidebar, about page and JSON-LD sameAs. */
export const profileLinks = [
  { label: "LinkedIn", href: site.author.linkedin },
  { label: "GitHub", href: site.author.github },
].filter((l) => l.href);
