"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/** Swipe/keyboard/arrow navigation around the server-rendered slides. Without JS the track still scrolls. */
export function DeckNav({ count, label, children }: { count: number; label: string; children: ReactNode }) {
  const track = useRef<HTMLOListElement>(null);
  const [at, setAt] = useState(0);

  // The first time the deck comes into view, the slides lean left once to show there is more to the side.
  const [hint, setHint] = useState(false);
  useEffect(() => {
    const el = track.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        if (el.scrollLeft === 0) setHint(true);
      },
      { threshold: 0.7 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const go = (n: number) => {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.max(0, Math.min(count - 1, n)) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "ArrowRight") go(at + 1);
    else if (e.key === "ArrowLeft") go(at - 1);
    else return;
    e.preventDefault();
  };

  return (
    <section className="deck" aria-roledescription="카드뉴스" aria-label={label}>
      <ol
        ref={track}
        className={hint ? "deck__track deck__track--hint" : "deck__track"}
        onAnimationEnd={() => setHint(false)}
        tabIndex={0}
        onKeyDown={onKey}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {children}
      </ol>
      <button type="button" className="deck__arrow deck__arrow--prev" onClick={() => go(at - 1)} disabled={at === 0} aria-label="이전 카드">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <button type="button" className="deck__arrow deck__arrow--next" onClick={() => go(at + 1)} disabled={at === count - 1} aria-label="다음 카드">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <div className="deck__meter">
        <div className="deck__dots" aria-hidden="true">
          {Array.from({ length: count }, (_, i) => (
            <button key={i} type="button" tabIndex={-1} className={i === at ? "on" : ""} onClick={() => go(i)} />
          ))}
        </div>
        <p className="deck__count" aria-live="polite">
          <b>{at + 1}</b> / {count}
        </p>
      </div>
    </section>
  );
}
