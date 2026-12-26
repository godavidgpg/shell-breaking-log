/** The live address. Used whenever a production build has no better answer, so canonical links never say localhost. */
const PRODUCTION_URL = "https://shell-breaking-log.vercel.app";
const isLocal = (u?: string) => !u || /\/\/(localhost|127\.0\.0\.1)/.test(u);

function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL;
  // A localhost value copied from .env.example into the host's settings must not win in production.
  if (!isLocal(fromEnv) || process.env.NODE_ENV !== "production") return fromEnv ?? "http://localhost:3000";
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : PRODUCTION_URL;
}

export const site = {
  name: "David's Tech Blog",
  tagline: "만든 게임은 바로 해 보고, 만든 과정은 카드로 넘겨 보는 블로그",
  description:
    "AI 서비스·사업, 전략 기획을 준비하는 David가 AI와 함께 만든 웹 게임을 올리고, 만들면서 막힌 지점과 배운 점을 카드뉴스와 글로 정리하는 기술 블로그입니다.",
  // A real NEXT_PUBLIC_SITE_URL wins; otherwise the Vercel production domain, then PRODUCTION_URL. Dev stays on localhost.
  url: siteUrl().replace(/\/$/, ""),
  locale: "ko_KR",
  author: {
    name: process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "David",
    /** The mascot's name, and the nickname the older posts were written under. */
    nickname: "거북왕",
    bio: "AI 서비스·사업, 전략 기획 지망생. 만들고 싶은 것을 AI와 같이 직접 만들어 보고, 그 과정을 숨김없이 적습니다.",
    github: process.env.NEXT_PUBLIC_AUTHOR_GITHUB ?? "https://github.com/godavidgpg",
    /** Full LinkedIn profile URL. Empty = the link is not rendered anywhere. */
    linkedin: process.env.NEXT_PUBLIC_AUTHOR_LINKEDIN ?? "https://www.linkedin.com/in/david-gopyunggang/",
  },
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
