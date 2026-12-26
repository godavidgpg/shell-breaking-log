import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { Play } from "@/components/Icons";
import { games } from "@/lib/games";
import { pageMeta } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "웹 게임 플레이: 설치 없이 바로 하는 무료 게임",
  description: `${site.author.name}가 만든 웹 게임 모음입니다. 설치와 가입 없이 브라우저에서 바로 할 수 있고, 광고와 결제가 없습니다.`,
  path: "/play",
});

export default function PlayIndex() {
  return (
    <>
      <header className="max-w-2xl">
        <h1 className="text-4xl font-bold tracking-[-0.035em] sm:text-5xl">플레이</h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">
          직접 만든 웹 게임입니다. 설치와 가입 없이 브라우저에서 바로 할 수 있고, 광고와 결제가 없습니다.
        </p>
      </header>
      <ul className="mt-12 border-t border-border">
        {games.map((g) => (
          <li key={g.slug} className="reveal grid gap-6 border-b border-border py-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] md:items-center md:gap-10">
            <ViewTransition name={`game-${g.slug}`} share="morph" default="none">
              <Link href={`/play/${g.slug}`} className="block overflow-hidden rounded-xl border border-border bg-card" tabIndex={-1} aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element -- pixel art; the optimizer's resampling blurs it */}
                <img src={g.cover} alt="" width={1932} height={828} className="aspect-[2/1] w-full object-cover object-left" />
              </Link>
            </ViewTransition>
            <div>
              <p className="text-sm text-muted">{g.genre}</p>
              <ViewTransition name={`game-title-${g.slug}`} share="text-morph" default="none">
                <h2 className="mt-1 w-fit text-2xl font-bold">
                  <Link href={`/play/${g.slug}`} className="transition-colors hover:text-primary">{g.title}</Link>
                </h2>
              </ViewTransition>
              <p className="mt-2 leading-relaxed text-muted">{g.description}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/play/${g.slug}`} className="btn"><Play />플레이</Link>
                {g.post && <Link href={`/posts/${g.post}`} className="btn btn--line">만든 과정</Link>}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
