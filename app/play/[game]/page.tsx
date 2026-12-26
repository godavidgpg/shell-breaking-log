import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, ViewTransition } from "react";
import { ArrowRight, ArrowUpRight, Play } from "@/components/Icons";
import { JsonLd } from "@/components/JsonLd";
import { LoopVideo } from "@/components/LoopVideo";
import { formatDate } from "@/components/PostList";
import { games, getGame } from "@/lib/games";
import { pageMeta, personId } from "@/lib/seo";
import { site } from "@/lib/site";

export function generateStaticParams() {
  return games.map((g) => ({ game: g.slug }));
}

export async function generateMetadata({ params }: PageProps<"/play/[game]">): Promise<Metadata> {
  const g = getGame((await params).game);
  if (!g) return { title: "게임을 찾을 수 없어요", robots: { index: false } };
  return pageMeta({ title: `${g.title}: ${g.tagline} 웹 게임`, description: `${g.description} 설치 없이 브라우저에서 무료로 할 수 있습니다.`, path: `/play/${g.slug}`, image: g.cover });
}

// params are runtime data when a route is re-rendered after revalidation, so the body streams inside Suspense.
export default function GamePage({ params }: PageProps<"/play/[game]">) {
  return (
    <Suspense fallback={<p className="text-muted">불러오는 중...</p>}>
      <GameView params={params} />
    </Suspense>
  );
}

async function GameView({ params }: { params: Promise<{ game: string }> }) {
  const g = getGame((await params).game);
  if (!g) notFound();
  const url = `${site.url}/play/${g.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: g.title,
    description: g.description,
    url,
    image: `${site.url}${g.cover}`,
    genre: g.genre,
    inLanguage: "ko",
    gamePlatform: "Web browser",
    applicationCategory: "Game",
    operatingSystem: "Any",
    datePublished: g.released,
    offers: { "@type": "Offer", price: 0, priceCurrency: "KRW" },
    author: { "@type": "Person", "@id": personId, name: site.author.name, url: `${site.url}/about` },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "홈", item: site.url },
      { "@type": "ListItem", position: 2, name: "플레이", item: `${site.url}/play` },
      { "@type": "ListItem", position: 3, name: g.title, item: url },
    ],
  };

  return (
    <div className="grid gap-7 lg:grid-cols-[408px_minmax(0,1fr)] lg:gap-14">
      <JsonLd data={jsonLd} />
      <JsonLd data={breadcrumbJsonLd} />
      {/* The game is a phone-sized page. Wide screens get it running in a frame; phones get the cover and open it full screen.
          Both sit in one box so the cover on the previous page has a single element to morph into. */}
      <ViewTransition name={`game-${g.slug}`} share="morph" default="none">
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="hidden rounded-[30px] border border-border bg-[#0b0b0c] p-2 shadow-[0_30px_60px_-30px_rgb(0_0_0/0.45)] lg:block">
            <iframe src={g.src} title={`${g.title} 게임 화면`} width={390} height={760} loading="lazy" allow="autoplay; fullscreen" className="block h-[760px] w-[390px] rounded-[22px] bg-[#3a2634]" />
          </div>
          <div className="overflow-hidden rounded-xl border border-border lg:hidden">
            {g.clip ? (
              <LoopVideo src={g.clip} poster={g.cover} alt={g.coverAlt} width={1932} height={828} priority className="aspect-[2/1]" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element -- pixel art; the optimizer's resampling blurs it
              <img src={g.cover} alt={g.coverAlt} width={1932} height={828} fetchPriority="high" className="aspect-[2/1] w-full object-cover object-left" />
            )}
          </div>
        </div>
      </ViewTransition>
      <article className="min-w-0 lg:pt-2">
        <nav aria-label="현재 위치" className="text-sm text-muted">
          <ol className="flex gap-1.5">
            <li><Link href="/play" className="transition-colors hover:text-fg">플레이</Link></li>
            <li aria-hidden="true">/</li>
            <li>{g.genre}</li>
          </ol>
        </nav>
        <ViewTransition name={`game-title-${g.slug}`} share="text-morph" default="none">
          <h1 className="mt-4 w-fit text-4xl font-bold tracking-[-0.035em] sm:text-5xl">{g.title}</h1>
        </ViewTransition>
        <p className="mt-3 text-xl text-muted">{g.tagline}</p>

        <div className="mt-6 flex flex-wrap gap-2">
          <a href={g.src} className="btn lg:hidden"><Play />전체 화면으로 플레이</a>
          <a href={g.src} target="_blank" rel="noopener" className="btn btn--line hidden lg:inline-flex">새 창에서 크게 하기<ArrowUpRight /></a>
          {g.post && <Link href={`/posts/${g.post}`} className="btn btn--line">만든 과정<ArrowRight /></Link>}
        </div>

        <p className="mt-8 max-w-[40rem] text-[1.0625rem] leading-[1.8]">{g.description}</p>

        <dl className="mt-8 grid grid-cols-2 border-t border-border sm:grid-cols-4">
          {g.facts.map((f) => (
            <div key={f.label} className="border-b border-border py-4 pr-4">
              <dt className="text-sm text-muted">{f.label}</dt>
              <dd className="mt-1 font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 text-xl font-semibold">하는 법</h2>
        <ol className="mt-4 max-w-[40rem] space-y-3">
          {g.howTo.map((s, i) => (
            <li key={s} className="grid grid-cols-[1.75rem_1fr] leading-relaxed">
              <span className="font-mono text-sm leading-7 text-muted tabular-nums">{i + 1}</span>
              <span>{s}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-xl font-semibold">알아 둘 것</h2>
        <ul className="mt-4 max-w-[40rem] space-y-2 leading-relaxed text-muted">
          <li>진행 상황은 이 브라우저에만 저장됩니다. 브라우저 기록을 지우면 사라집니다.</li>
          <li>회사와 주가는 지어낸 것입니다. 실제 종목의 추천이나 투자 권유가 아닙니다.</li>
          <li>광고와 결제가 없고, 개인 정보를 모으지 않습니다.</li>
        </ul>

        <p className="mt-12 border-t border-border pt-5 text-sm leading-relaxed text-muted">
          <time dateTime={g.released}>{formatDate(g.released)}</time> 공개.{" "}
          {g.credits.map((c, i) => (
            <span key={c.what}>
              {i > 0 && ", "}
              {c.what}:{" "}
              {c.href ? <a href={c.href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 transition-colors hover:text-fg">{c.who}</a> : c.who}
            </span>
          ))}
          .
        </p>
      </article>
    </div>
  );
}
