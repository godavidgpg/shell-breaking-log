import type { Metadata } from "next";
import { Noto_Sans_KR, Jua, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { Mascot } from "@/components/Mascot";
import { personId } from "@/lib/seo";
import { site } from "@/lib/site";
import "./globals.css";

const notoSansKr = Noto_Sans_KR({
  variable: "--font-noto-sans-kr",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const jua = Jua({ variable: "--font-jua", subsets: ["latin"], weight: "400", display: "swap" });

const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  // Korean glyphs are about twice as wide as Latin ones, so the suffix stays short for SERP titles.
  title: { default: site.name, template: `%s | ${site.author.name}` },
  description: site.description,
  openGraph: { type: "website", locale: site.locale, siteName: site.name, title: site.name, description: site.description },
  twitter: { card: "summary_large_image" },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

// Evaluated once at build time; a render-time new Date() would block prerendering.
const buildYear = new Date().getFullYear();

const websiteJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: site.name,
  url: site.url,
  description: site.description,
  inLanguage: "ko",
  author: { "@type": "Person", "@id": personId, name: site.author.name, url: `${site.url}/about` },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${notoSansKr.variable} ${jua.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd).replace(/</g, "\\u003c") }} />
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-card focus:px-3 focus:py-2 focus:rounded">
          본문으로 건너뛰기
        </a>
        <header className="border-b border-border bg-card/80 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between gap-4 py-3">
              <Link href="/" className="flex items-center gap-2 min-w-0" aria-label={`${site.name} 홈`}>
                <Mascot size={40} />
                <span className="font-display text-xl sm:text-2xl text-primary truncate">{site.name}</span>
              </Link>
              <form action="/search" className="hidden sm:flex items-center" role="search">
                <label htmlFor="q" className="sr-only">검색</label>
                <input
                  id="q"
                  name="q"
                  type="search"
                  placeholder="검색"
                  className="w-44 rounded-full border border-border bg-bg px-4 py-1.5 text-sm outline-none focus:border-primary"
                />
              </form>
            </div>
            <nav aria-label="카테고리" className="-mx-4 px-4 overflow-x-auto">
              <ul className="flex gap-1 pb-2 text-sm font-medium whitespace-nowrap">
                <li><Link href="/" className="inline-block rounded-full px-3 py-1 hover:bg-primary-soft">전체</Link></li>
                {site.categories.map((c) => (
                  <li key={c}>
                    <Link href={`/category/${encodeURIComponent(c)}`} className="inline-block rounded-full px-3 py-1 hover:bg-primary-soft">{c}</Link>
                  </li>
                ))}
                <li><Link href="/about" className="inline-block rounded-full px-3 py-1 hover:bg-primary-soft">소개</Link></li>
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="flex-1 w-full mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="border-t border-border mt-12">
          <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
            <p>© {buildYear} {site.author.name}. {site.tagline}</p>
            <ul className="flex gap-4">
              <li><a href={site.author.github} target="_blank" rel="noopener noreferrer me">GitHub</a></li>
              <li><a href="/feed.xml">RSS</a></li>
              <li><Link href="/about">소개</Link></li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
