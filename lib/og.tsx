import { ImageResponse } from "next/og";
import { Mascot } from "@/components/Mascot";
import { site } from "./site";

export const ogSize = { width: 1200, height: 630 };

/** Fetch a Google Font subset containing only `text` as TTF, which satori can render (Korean included). */
async function loadGoogleFont(family: string, text: string) {
  const url = `https://fonts.googleapis.com/css2?family=${family}&text=${encodeURIComponent(text)}`;
  const css = await (await fetch(url, { cache: "force-cache" })).text();
  const resource = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/);
  if (!resource) throw new Error("font css did not include a ttf/otf source");
  const res = await fetch(resource[1], { cache: "force-cache" });
  if (!res.ok) throw new Error(`font download failed: ${res.status}`);
  return res.arrayBuffer();
}

export async function ogImage({ title, subtitle, kicker }: { title: string; subtitle?: string; kicker?: string }) {
  const text = [title, subtitle, kicker, site.name, site.author.name].filter(Boolean).join("");
  const font = await loadGoogleFont("Noto+Sans+KR:wght@700", text);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "linear-gradient(135deg, #e4eef9 0%, #fbfaf6 60%, #fdf1d6 100%)",
          padding: 64,
          fontFamily: "Noto Sans KR",
          color: "#1b2a3a",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1 }}>
          <div style={{ display: "flex", fontSize: 28, color: "#2b5c9e" }}>{kicker ?? site.name}</div>
          <div style={{ display: "flex", fontSize: title.length > 30 ? 56 : 68, fontWeight: 700, lineHeight: 1.25, maxWidth: 820 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 28, color: "#5f6b7a" }}>{subtitle ?? site.tagline}</div>
        </div>
        <div style={{ display: "flex", alignItems: "flex-end" }}>
          <Mascot size={300} title="" svgOnly />
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Noto Sans KR", data: font, weight: 700, style: "normal" }] },
  );
}
