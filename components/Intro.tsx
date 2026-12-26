"use client";

import { useEffect, useRef, type AnimationEvent } from "react";

/** How long the headline's own sequence runs after the curtain has lifted (the marker sweep ends last). */
const HERO_SETTLE_MS = 2600;

/**
 * Opening curtain for the home page: the name rolls in, a line draws, the panel lifts.
 * Pure CSS. It shows only when <html data-intro="play">, which the inline script in app/layout.tsx
 * sets on the first visit of a browser session (never with "reduce motion"). The attribute becomes
 * "done" so coming back to the home page does not replay it, but only after the headline behind the
 * curtain has finished: the headline's delays read --intro-delay from that attribute, and dropping it
 * mid-way made the rolling word jump straight to its last word.
 */
export function Intro({ word }: { word: string }) {
  const lifted = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finish = () => {
    if (document.documentElement.dataset.intro === "play") document.documentElement.dataset.intro = "done";
  };
  const done = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    lifted.current = true;
    timer.current = setTimeout(finish, HERO_SETTLE_MS);
  };
  // Leaving the home page before the timer fires still counts as "seen".
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (lifted.current) finish();
    },
    [],
  );
  return (
    <div className="curtain" aria-hidden="true" onAnimationEnd={done}>
      <p className="curtain__word">
        {[...word].map((ch, i) => (
          <span key={i} style={{ "--i": i } as React.CSSProperties}>
            {ch === " " ? "\u00a0" : ch}
          </span>
        ))}
      </p>
      <i className="curtain__bar" />
    </div>
  );
}
