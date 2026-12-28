import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/Avatar";
import { Follow } from "@/components/Follow";
import { JsonLd } from "@/components/JsonLd";
import { Mascot } from "@/components/Mascot";
import { games } from "@/lib/games";
import { profilePhoto } from "@/lib/profile";
import { pageMeta, personId } from "@/lib/seo";
import { profileLinks, site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  // The name people search for goes first; the template's "| David Go" suffix would only repeat it.
  title: `${site.author.name}(${site.author.nameKo}) 소개 | ${site.name}`,
  absoluteTitle: true,
  description: `${site.name}를 쓰는 ${site.author.name}(${site.author.nameKo})는 누구인지, AI로 무엇을 만들고 무엇을 기록하는지, 마스코트 ${site.author.nickname}은 왜 거북이인지 소개합니다.`,
  path: "/about",
});

const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    "@id": personId,
    name: site.author.name,
    alternateName: [site.author.nameKo, site.author.nickname],
    image: `${site.url}${profilePhoto() ?? "/opengraph-image"}`,
    description: site.author.bio,
    url: `${site.url}/about`,
    sameAs: profileLinks.map((l) => l.href),
    knowsAbout: ["AI 서비스 기획", "사업 기획", "전략 기획", "AI", "LLM 애플리케이션", "Next.js"],
  },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-[44rem]">
      <JsonLd data={profileJsonLd} />
      <Avatar size={112} className="mb-7" />
      <h1 className="text-4xl font-bold tracking-[-0.035em] sm:text-5xl">{site.author.fullName}</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">{site.author.bio}</p>
      <div className="prose mt-12">
        <h2>이 블로그는 무엇을 올리나요?</h2>
        <p>
          AI로 만든 것은 무엇이든 올립니다. 올리는 것은 두 가지입니다. 하나는 결과물입니다. 지금은 직접 만든 웹 게임이 있고,{" "}
          <Link href="/play">플레이</Link>에서 설치 없이 바로 해 볼 수 있습니다. 다른 하나는 만든 과정입니다. 중간에 막혔던
          지점과 배운 것을 넘겨 보는 카드와 글로 남깁니다.
          전문가의 정답이 아니라 초보의 과정을 그대로 적는 것이 목표라서, 틀린 부분이 있으면 나중에 글 상단에 수정
          이력을 남깁니다.
        </p>
        <h2>지금 할 수 있는 게임은 무엇인가요?</h2>
        <ul>
          {games.map((g) => (
            <li key={g.slug}>
              <Link href={`/play/${g.slug}`}>{g.title}</Link>: {g.tagline}
            </li>
          ))}
        </ul>
        <h2>AI는 어디까지 쓰나요?</h2>
        <p>
          많이 씁니다. 코드와 그림은 AI 코딩 도구가 만들고, 저는 무엇을 만들지 정하고 직접 써 보고 고칠 곳을
          짚습니다. 어느 부분을 누가 했는지는 글마다 적습니다.
        </p>
        <h2>마스코트는 왜 거북이인가요?</h2>
        <div className="flex items-center gap-5">
          <div className="shrink-0">
            <Mascot size={96} />
          </div>
          <p>
            이 블로그의 옛 이름은 &lsquo;{site.author.nickname}의 껍질깨기 기록&rsquo;이었습니다. 느리지만 꾸준히, 그리고 언젠가는
            껍질을 깨고 나오는 모습이 저와 닮아서 고른 이름입니다. 등껍질에 난 금은 오늘 하나 더 배운 흔적입니다.
          </p>
        </div>
        <h2>어떤 주제를 다루나요?</h2>
        <ul>
          {site.categories.map((c) => (
            <li key={c}>
              <Link href={`/category/${encodeURIComponent(c)}`}>{c}</Link>
            </li>
          ))}
        </ul>
        <h2>연락처</h2>
        <ul>
          {profileLinks.map((l) => (
            <li key={l.label}>
              {l.label}: <a href={l.href} target="_blank" rel="noopener noreferrer me">{l.href.replace(/^https?:\/\/(www\.)?/, "")}</a>
            </li>
          ))}
        </ul>
        <h2>방문 통계</h2>
        <p>
          어떤 글이 얼마나 읽히는지 알기 위해 방문 수를 직접 셉니다. 광고나 바깥 분석 도구는 쓰지 않고, 쿠키와 IP 주소는 저장하지 않습니다.
          브라우저에서 추적 거부를 켜 두면 브라우저에 아무것도 남기지 않습니다.
        </p>
      </div>
      <Follow id="follow" className="mt-8 scroll-mt-24" />
    </article>
  );
}
