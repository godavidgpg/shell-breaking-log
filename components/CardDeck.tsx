import Link from "next/link";
import type { Card } from "@/lib/posts";
import { site } from "@/lib/site";
import { CountUp } from "./CountUp";
import { DeckNav } from "./DeckNav";

/** `**text**` becomes a highlight; everything else is plain text. */
function rich(text: string) {
  return text.split("**").map((s, i) => (i % 2 ? <mark key={i}>{s}</mark> : s));
}

/**
 * Card-news slides for a post. Every size inside a card is in cqw (1% of the card's width),
 * so the same markup is a 4:5 slide on the page and a 1080×1350 image in scripts/export-cards.mjs.
 */
export function CardDeck({ cards, title }: { cards: Card[]; title: string }) {
  return (
    <DeckNav count={cards.length} label={`${title}, 카드 ${cards.length}장`}>
      {cards.map((c, i) => (
        <li key={i} className={`card card--${c.layout}`} data-card aria-label={`${cards.length}장 중 ${i + 1}번째`}>
          <div className="card__in">
            <CardBody card={c} first={i === 0} />
            <p className="card__foot">
              <span className="card__brand">{site.name}</span>
              <span className="card__no">
                {i + 1} / {cards.length}
              </span>
            </p>
          </div>
        </li>
      ))}
    </DeckNav>
  );
}

function CardBody({ card: c, first }: { card: Card; first: boolean }) {
  // The post's own <h1> already carries the headline, so the cover repeats it as a paragraph.
  const Title = c.layout === "cover" ? "p" : "h2";
  const picture = c.image && (
    // eslint-disable-next-line @next/next/no-img-element -- slides are exported as-is; the optimizer would resize them
    <img src={c.image} alt={c.alt ?? ""} loading={first ? "eager" : "lazy"} decoding="async" className={c.pixel ? "is-pixel" : undefined} />
  );
  return (
    <>
      <div className="card__head">
        {c.layout === "end" && picture && <div className="card__badge">{picture}</div>}
        <Title className="card__title">{rich(c.title)}</Title>
        {c.body && <p className="card__body">{rich(c.body)}</p>}
        {c.layout === "end" && c.href && (
          <Link href={c.href} className="card__cta">
            {c.cta ?? "보러 가기"}
          </Link>
        )}
      </div>
      {c.layout === "list" && c.items && (
        <dl className="card__list">
          {c.items.map((it) => (
            <div key={it.label}>
              <dt>{it.label}</dt>
              <dd>{rich(it.text)}</dd>
            </div>
          ))}
        </dl>
      )}
      {c.layout === "stat" && c.items && (
        <dl className="card__stats">
          {c.items.map((it) => (
            <div key={it.text}>
              <dt><CountUp value={it.text} /></dt>
              <dd>{it.label}</dd>
            </div>
          ))}
        </dl>
      )}
      {c.layout !== "end" && picture && <div className="card__media">{picture}</div>}
      {c.note && <p className="card__note">{c.note}</p>}
    </>
  );
}
