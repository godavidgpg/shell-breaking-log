export const site = {
  name: "거북왕의 껍질깨기 기록",
  tagline: "게임을 사랑하는 기획자 지망생이 AI와 함께 껍질을 깨는 기록",
  description:
    "게임과 기획을 좋아하는 AI 입문자 '거북왕'이 직접 만들어 본 프로젝트, 삽질, 배운 점을 기록하는 기술 블로그입니다.",
  // NEXT_PUBLIC_SITE_URL wins; on Vercel the production domain is used automatically so canonical/sitemap never point at localhost.
  url: (
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")
  ).replace(/\/$/, ""),
  locale: "ko_KR",
  author: {
    name: process.env.NEXT_PUBLIC_AUTHOR_NAME ?? "거북왕",
    bio: "게임을 사랑하고 기획을 좋아하는 AI 입문자. 아직 껍질 속이지만 매일 조금씩 금을 내는 중입니다.",
    github: process.env.NEXT_PUBLIC_AUTHOR_GITHUB ?? "https://github.com/godavidgpg",
  },
  /** Optional custom mascot picture (e.g. "/mascot.png" placed in public/). Empty = built-in SVG turtle king. */
  mascotImage: process.env.NEXT_PUBLIC_MASCOT_URL ?? "",
  categories: ["AI", "게임", "기획", "개발", "회고"] as const,
};

export type Category = (typeof site.categories)[number];
