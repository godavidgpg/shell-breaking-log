"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A still picture that turns into a muted looping clip while it is on screen.
 * The clip is not downloaded until the box is visible, and never when the visitor asked for reduced motion.
 */
export function LoopVideo({ src, poster, alt, width, height, className = "", priority = false }: { src: string; poster: string; alt: string; width: number; height: number; className?: string; priority?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const el = box.current;
    const v = video.current;
    if (!el || !v || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!v.getAttribute("src")) v.src = src;
          v.play().catch(() => {});
        } else v.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [src]);

  return (
    <div ref={box} className={`loop ${className}`} data-live={live}>
      {/* eslint-disable-next-line @next/next/no-img-element -- pixel art; the optimizer's resampling blurs it */}
      <img src={poster} alt={alt} width={width} height={height} fetchPriority={priority ? "high" : "auto"} />
      <video ref={video} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onPlaying={() => setLive(true)} />
    </div>
  );
}
