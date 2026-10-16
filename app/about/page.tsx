import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { Mascot } from "@/components/Mascot";
import { pageMeta, personId } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: "소개",
  description: `${site.author.name}은 누구인가요? ${site.name}을 쓰는 사람과 마스코트, 블로그를 만든 이유를 소개합니다.`,
  path: "/about",
});

const profileJsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  mainEntity: {
    "@type": "Person",
    "@id": personId,
    name: site.author.name,
    image: `${site.url}/opengraph-image`,
    description: site.author.bio,
    url: `${site.url}/about`,
    sameAs: [site.author.github],
    knowsAbout: ["게임 기획", "AI", "LLM 애플리케이션", "Next.js"],
  },
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl">
      <JsonLd data={profileJsonLd} />
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <Mascot size={180} />
        <div>
          <h1 className="font-display text-3xl text-primary">{site.author.name}은 누구인가요?</h1>
          <p className="mt-3 text-lg">{site.author.bio}</p>
        </div>
      </div>
      <div className="prose mt-10">
        <h2>이 블로그는 무엇을 기록하나요?</h2>
        <p>
          게임을 사랑하고 기획을 좋아하는 AI 입문자가 직접 만들어 본 프로젝트, 중간에 막혔던 지점, 그리고
          배운 것을 남깁니다. 전문가의 정답이 아니라 초보의 과정을 그대로 적는 것이 목표입니다. 그래서
          틀린 부분이 있으면 나중에 글 상단에 수정 이력을 남깁니다.
        </p>
        <h2>왜 거북이인가요?</h2>
        <p>
          느리지만 꾸준히, 그리고 언젠가는 껍질을 깨고 나오는 모습이 지금의 저와 닮아서입니다. 마스코트
          거북이는 포니테일과 타원 안경을 쓰고 게임 패드를 쥐고 있는데, 등껍질에 난 금은 오늘 하나 더 배운
          흔적입니다.
        </p>
        <h2>어떤 주제를 다루나요?</h2>
        <ul>
          {site.categories.map((c) => (
            <li key={c}>
              <Link href={`/category/${encodeURIComponent(c)}`}>{c}</Link>
            </li>
          ))}
        </ul>
        <h2>연락처</h2>
        <p>
          GitHub: <a href={site.author.github} target="_blank" rel="noopener noreferrer me">{site.author.github}</a>
        </p>
      </div>
    </article>
  );
}
