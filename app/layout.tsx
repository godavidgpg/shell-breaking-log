import type { Metadata } from "next";
import { Geist_Mono } from "next/font/google";
import Link from "next/link";
import { ArrowUpRight, Search } from "@/components/Icons";
import { OwnerLink } from "@/components/OwnerLink";
import { Pulse } from "@/components/Pulse";
import { personId } from "@/lib/seo";
import { profileLinks, site } from "@/lib/site";
// Pretendard (SIL OFL), self-hosted from the npm package and split by unicode-range so a page only downloads the glyph groups it uses.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  // Korean glyphs are about twice as wide as Latin ones, so the suffix stays short for SERP titles.
  title: { default: site.name, template: `%s | ${site.author.name}` },
  description: site.description,
  openGraph: { type: "website", locale: site.locale, siteName: site.name, title: site.name, description: site.description },
  twitter: { card: "summary_large_image" },
  verification: {
    ...(site.verification.google ? { google: site.verification.google } : {}),
    ...(site.verification.naver ? { other: { "naver-site-verification": site.verification.naver } } : {}),
  },
};

// Evaluated once at build time; a render-time new Date() would block prerendering.
const buildYear = new Date().getFullYear();

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  alternateName: `${site.author.name}(${site.author.nameKo})의 기술 블로그`,
  url: site.url,
  description: site.description,
  inLanguage: "ko",
  author: { "@type": "Person", "@id": personId, name: site.author.name, url: `${site.url}/about` },
};

// html[data-intro="play"] is what the curtain and the hero's delays key off (see "Opening" in globals.css).
const introScript = `try{if(location.pathname==="/"&&!sessionStorage.getItem("intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.intro="play";sessionStorage.setItem("intro","1")}}catch(e){}`;

const nav = [
  { href: "/#writing", label: "글" },
  { href: "/play", label: "플레이" },
  { href: "/about", label: "소개" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" data-scroll-behavior="smooth" className={`${geistMono.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full flex flex-col">
        {/* Decides before the first paint whether the home page opens with its curtain: once per browser session, never with "reduce motion". */}
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c") }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-bg focus:px-3 focus:py-2 focus:rounded">
          본문으로 건너뛰기
        </a>
        <header className="site-header sticky top-0 z-40 border-b border-border bg-bg">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-5">
            <Link href="/" className="shrink-0 text-[15px] font-semibold tracking-tight" aria-label={`${site.name} 홈`}>
              {site.name}
            </Link>
            <nav aria-label="주 메뉴">
              <ul className="flex items-center text-sm text-muted">
                {nav.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="inline-block px-2.5 py-2 transition-colors hover:text-fg sm:px-3">{n.label}</Link>
                  </li>
                ))}
                <li>
                  <Link href="/search" aria-label="검색" className="ml-1 grid h-9 w-9 place-items-center text-base transition-colors hover:text-fg">
                    <Search />
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1 w-full mx-auto max-w-5xl px-5 py-10 sm:py-16">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto max-w-5xl px-5 py-8 text-sm text-muted flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p>© {buildYear} {site.author.fullName}</p>
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {profileLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer me" className="inline-flex items-center gap-1 transition-colors hover:text-fg">
                    {l.label}
                    <ArrowUpRight />
                  </a>
                </li>
              ))}
              {site.follow.action && <li><Link href="/about#follow" className="transition-colors hover:text-fg">팔로우</Link></li>}
              <li><a href="/feed.xml" className="transition-colors hover:text-fg">RSS</a></li>
              <li><Link href="/about" className="transition-colors hover:text-fg">소개</Link></li>
              <OwnerLink />
            </ul>
          </div>
        </footer>
        {/* Anonymous visit statistics for the owner's dashboard (/admin/analytics). No cookie, no third party. */}
        <Pulse />
      </body>
    </html>
  );
}
