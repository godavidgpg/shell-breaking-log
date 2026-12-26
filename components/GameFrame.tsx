"use client";

import { useEffect, useRef } from "react";

/**
 * The game running inside a phone-sized frame (wide screens only).
 * The frame starts empty and is pointed at the game only while this page is the one on screen:
 * a route the visitor has left is kept alive in the background, and a game left loaded there keeps
 * running and playing its music over every other page. location.replace is used instead of the src
 * attribute so loading and unloading the game never adds a step to the Back button.
 */
export function GameFrame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 1024px)");
    const point = (to: string) => {
      const win = el.contentWindow;
      if (win && win.location.href !== to) win.location.replace(to);
    };
    const sync = () => point(wide.matches ? new URL(src, window.location.href).href : "about:blank");
    sync();
    wide.addEventListener("change", sync);
    return () => {
      wide.removeEventListener("change", sync);
      point("about:blank");
    };
  }, [src]);
  return <iframe ref={ref} title={title} width={390} height={760} allow="autoplay; fullscreen" className="block h-[760px] w-[390px] rounded-[22px] bg-[#3a2634]" />;
}
