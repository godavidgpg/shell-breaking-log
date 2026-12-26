import { ogImage, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = site.name;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ title: "AI로 만들고, 만든 과정을 기록합니다.", subtitle: site.tagline, kicker: site.name });
}
