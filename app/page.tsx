import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import { ViewTransition } from "react";
import { Avatar } from "@/components/Avatar";
import { Follow } from "@/components/Follow";
import { Intro } from "@/components/Intro";
import { Parade } from "@/components/Parade";
import { Tilt } from "@/components/Tilt";
import { ArrowRight, ArrowUpRight, Play } from "@/components/Icons";
import { LoopVideo } from "@/components/LoopVideo";
import { PostList } from "@/components/PostList";
import { games } from "@/lib/games";
import { getAllPosts } from "@/lib/posts";
import { pageMeta } from "@/lib/seo";
import { profileLinks, site } from "@/lib/site";

export const metadata = pageMeta({ title: site.homeTitle, description: site.description, path: "/", absoluteTitle: true });

function fanPictures(slug: string): string[] {
  const dir = path.join(process.cwd(), "public", "media", "cards", slug);
  if (!fs.existsSync(dir)) return [];
  const all = fs.readdirSync(dir).filter((f) => f.endsWith(".jpg")).sort().map((f) => `/media/cards/${slug}/${f}`);
  if (all.length < 5) return all;
  const [cover, ...rest] = all;
  const pick = (t: number) => rest[Math.round(t * (rest.length - 1))];
  return [pick(0.6), pick(0), cover, pick(0.3), pick(1)];
}

export default function Home() {
  // shortcut: no pagination, all posts render on one page; add it past ~60 posts
  const posts = getAllPosts();
  const game = games[0];
  // The newest card post, fanned out beside the headline. Its small slide pictures come from scripts/export-cards.mjs;
  // five of them are shown: the cover in the middle (drawn last, so on top) and four picked evenly from the rest.
  const deck = posts.find((p) => p.cards);
  const fan = deck ? fanPictures(deck.slug) : [];
  return (
    <>
      <Intro word={site.name} />
      <section className="grid items-center gap-x-10 gap-y-12 lg:grid-cols-[minmax(0,1fr)_28rem]">
        <div className="max-w-2xl">
          {/* The words the slot rolls through before it lands are CSS content, so the heading's text stays one clean sentence. */}
          <h1 className="hero-title text-[2.6rem] font-bold leading-[1.14] tracking-[-0.04em] sm:text-[3.6rem]">
            <span className="hero-line">
              <span className="punch" style={{ "--w": 0 } as React.CSSProperties}>AI로</span>{" "}
              <span className="punch" style={{ "--w": 1 } as React.CSSProperties}>만들고,</span>
            </span>
            <span className="hero-line">
              <span className="punch" style={{ "--w": 2 } as React.CSSProperties}>만든</span>{" "}
              <span className="roll"><span className="roll__col"><span>과정을</span></span></span>
            </span>
            <span className="hero-line">
              <span className="punch" style={{ "--w": 4 } as React.CSSProperties}><span className="sweep">기록합니다.</span></span>
            </span>
          </h1>
          <p className="hero-rise mt-6 text-lg leading-relaxed text-muted">{site.description}</p>
          <ul className="hero-rise hero-rise--late mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium">
            <li className="w-full sm:w-auto">
              <Link href="/about" className="inline-flex items-center gap-3 font-semibold">
                <Avatar size={40} />
                {site.author.fullName}
              </Link>
            </li>
            {profileLinks.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer me" className="ext inline-flex items-center gap-1 underline decoration-border decoration-[1.5px] underline-offset-4 transition-colors hover:decoration-fg">
                  {l.label}
                  <ArrowUpRight />
                </a>
              </li>
            ))}
            <li>
              <Link href="/about" className="ext inline-flex items-center gap-1 underline decoration-border decoration-[1.5px] underline-offset-4 transition-colors hover:decoration-fg">
                소개
                <ArrowRight />
              </Link>
            </li>
          </ul>
          <Follow className="hero-rise hero-rise--late mt-7" />
        </div>
        {deck && fan.length > 0 && (
          <Tilt className="fan">
            <Link href={`/posts/${deck.slug}`} className="fan__in" aria-label={`카드로 보기: ${deck.title}`}>
              {fan.map((src, i) => (
                // Only the middle slide (the one on top) is fetched early; the four behind it wait, so they do not race the stylesheet on a slow phone.
                // eslint-disable-next-line @next/next/no-img-element -- already sized for this slot by scripts/export-cards.mjs
                <img key={src} src={src} alt="" width={480} height={600} decoding="async" fetchPriority={src === fan[(fan.length - 1) / 2] ? "high" : "low"} className="fan__card" style={{ "--k": i - (fan.length - 1) / 2, "--o": Math.abs(i - (fan.length - 1) / 2) } as React.CSSProperties} />
              ))}
            </Link>
          </Tilt>
        )}
      </section>
      <Parade />

      {game && (
        <section aria-labelledby="play" className="mt-14 sm:mt-20">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="play" className="text-xl font-semibold">플레이</h2>
            <Link href="/play" className="text-sm text-muted transition-colors hover:text-fg">모든 게임</Link>
          </div>
          <ViewTransition name={`game-${game.slug}`} share="morph" default="none">
            <Link href={`/play/${game.slug}`} className="cover-reveal mt-5 block overflow-hidden rounded-xl border border-border bg-card" aria-label={`${game.title} 하러 가기`}>
              {game.clip ? (
                <LoopVideo src={game.clip} poster={game.cover} alt={game.coverAlt} width={1932} height={828} priority className="aspect-[2/1] sm:aspect-[21/9]" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element -- pixel art; the optimizer's resampling blurs it
                <img src={game.cover} alt={game.coverAlt} width={1932} height={828} fetchPriority="high" className="aspect-[2/1] w-full object-cover object-left sm:aspect-[21/9]" />
              )}
            </Link>
          </ViewTransition>
          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <ViewTransition name={`game-title-${game.slug}`} share="text-morph" default="none">
                <h3 className="w-fit text-2xl font-bold">{game.title}</h3>
              </ViewTransition>
              <p className="mt-1 text-muted">{game.tagline}. 설치 없이 브라우저에서, 무료로.</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Link href={`/play/${game.slug}`} className="btn"><Play />플레이</Link>
              {game.post && <Link href={`/posts/${game.post}`} className="btn btn--line">만든 과정</Link>}
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="writing-title" id="writing" className="mt-16 sm:mt-24">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2 id="writing-title" className="text-xl font-semibold">글</h2>
          <ul aria-label="카테고리" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
            {site.categories.map((c) => (
              <li key={c}>
                <Link href={`/category/${encodeURIComponent(c)}`} className="transition-colors hover:text-fg">{c}</Link>
              </li>
            ))}
          </ul>
        </div>
        <PostList posts={posts} />
      </section>
    </>
  );
}
