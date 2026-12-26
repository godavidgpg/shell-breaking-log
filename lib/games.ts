/**
 * Playable web games hosted on this site. The built files live in public/games/<slug>/
 * (copied by scripts/sync-game.mjs). Games here are free and carry no ads or payments.
 */
export type Game = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  /** Static entry file under public/. */
  src: string;
  /** Wide cover picture under public/. */
  cover: string;
  coverAlt: string;
  /** Short muted gameplay loop under public/, same shape as the cover. */
  clip?: string;
  genre: string;
  released: string; // YYYY-MM-DD
  /** Short facts shown beside the game. */
  facts: { label: string; value: string }[];
  howTo: string[];
  /** Slug of the post about how it was made. */
  post?: string;
  credits: { what: string; who: string; href?: string }[];
};

export const games: Game[] = [
  {
    slug: "buljang-defense",
    title: "불장 디펜스",
    tagline: "주식이 용사가 되는 방치형 디펜스",
    description:
      "가상 종목을 사면 그 회사가 용사가 되어 성벽을 지킵니다. 주가가 오르면 용사가 세지고, 내리면 약해집니다. 회사와 주가는 전부 지어낸 것이고 실제 시세를 쓰지 않습니다.",
    src: "/games/buljang-defense/index.html",
    cover: "/cards/buljang-defense/thumbnail.png",
    coverAlt: "불장 디펜스 전장. 성벽 왼쪽에 종목 용사들이 서 있고 오른쪽에서 곰과 박쥐가 몰려온다",
    clip: "/media/buljang-defense-loop.mp4",
    genre: "방치형 디펜스",
    released: "2026-12-26",
    facts: [
      { label: "종목", value: "60개" },
      { label: "업종", value: "10개" },
      { label: "엔딩까지", value: "4~5시간" },
      { label: "가격", value: "무료 · 광고 없음" },
    ],
    howTo: [
      "시장 탭에서 종목을 사면 그 회사가 용사로 나갑니다.",
      "같은 업종을 2종목 넘게 내보내면 시너지가 켜집니다.",
      "많이 오른 종목을 팔면 그 종목의 공격력이 쌓입니다.",
      "스테이지 100의 최종 보스를 잡으면 엔딩입니다.",
    ],
    post: "buljang-defense-making",
    credits: [
      { what: "성벽 벽돌과 탭 아이콘", who: "Kenney Tiny Dungeon (CC0)", href: "https://kenney.nl/assets/tiny-dungeon" },
      { what: "글꼴", who: "Galmuri (SIL OFL)", href: "https://github.com/quiple/galmuri" },
    ],
  },
];

export const getGame = (slug: string) => games.find((g) => g.slug === slug) ?? null;
