"use client";

import type { AnimationEvent } from "react";

/**
 * Opening curtain for the home page: the name rolls in, a line draws, the panel lifts.
 * Pure CSS. It shows only when <html data-intro="play">, which the inline script in app/layout.tsx
 * sets on the first visit of a browser session (never with "reduce motion"). When the lift ends the
 * attribute becomes "done", so coming back to the home page does not replay it.
 */
export function Intro({ word }: { word: string }) {
  const done = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) document.documentElement.dataset.intro = "done";
  };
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
