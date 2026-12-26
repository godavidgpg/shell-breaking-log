import Link from "next/link";
import { ArrowUpRight } from "@/components/Icons";
import { getAllTags } from "@/lib/posts";
import { profileLinks, site } from "@/lib/site";

export function Sidebar() {
  const tags = getAllTags();
  return (
    <aside className="space-y-10 text-sm">
      <section>
        <h2 className="font-semibold">{site.author.fullName}</h2>
        <p className="mt-2 leading-relaxed text-muted">{site.author.bio}</p>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
          {profileLinks.map((l) => (
            <li key={l.label}>
              <a href={l.href} target="_blank" rel="noopener noreferrer me" className="inline-flex items-center gap-1 text-muted transition-colors hover:text-fg">
                {l.label}
                <ArrowUpRight />
              </a>
            </li>
          ))}
          <li><Link href="/about" className="text-muted transition-colors hover:text-fg">소개</Link></li>
        </ul>
      </section>
      {tags.length > 0 && (
        <section>
          <h2 className="font-semibold">태그</h2>
          <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-muted">
            {tags.map(({ tag, count }) => (
              <li key={tag}>
                <Link href={`/tags/${encodeURIComponent(tag)}`} className="transition-colors hover:text-fg">
                  #{tag} <span className="font-mono text-xs tabular-nums">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  );
}
