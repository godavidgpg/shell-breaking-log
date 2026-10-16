import { ogImage, ogSize } from "@/lib/og";
import { site } from "@/lib/site";

export const alt = site.name;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage({ title: site.name, subtitle: site.tagline, kicker: `${site.author.name}의 기술 블로그` });
}
