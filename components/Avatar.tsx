import { profilePhoto } from "@/lib/profile";
import { site } from "@/lib/site";

/** Round author photo. Renders nothing until public/photos/profile.jpg exists. */
export function Avatar({ size, className = "" }: { size: number; className?: string }) {
  const src = profilePhoto();
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- one small local file, fixed size
    <img
      src={src}
      alt={`${site.author.name} 프로필 사진`}
      width={size}
      height={size}
      className={`avatar shrink-0 ${className}`}
      style={{ width: size, height: size }}
      decoding="async"
    />
  );
}
