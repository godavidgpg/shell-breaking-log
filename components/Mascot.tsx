import { site } from "@/lib/site";

/**
 * 거북왕 mascot: the turtle king. A sturdy blue turtle with a gold crown, poking out of a
 * cracking shell, with a ponytail, oval glasses and a game controller. Only basic SVG
 * shapes are used so the same drawing renders in the browser and inside next/og (satori).
 *
 * To use your own picture instead, set NEXT_PUBLIC_MASCOT_URL (e.g. /mascot.png in public/).
 * The OG image keeps the SVG so builds never depend on an external file.
 */
export function Mascot({ size = 160, title = "거북왕 마스코트", svgOnly = false }: { size?: number; title?: string; svgOnly?: boolean }) {
  if (site.mascotImage && !svgOnly) {
    // eslint-disable-next-line @next/next/no-img-element -- user-supplied mascot, dimensions known
    return <img src={site.mascotImage} alt={title} width={size} height={size} style={{ objectFit: "contain" }} {...(title ? {} : { "aria-hidden": true })} />;
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* shell: deep royal blue with a lighter dome */}
      <ellipse cx="100" cy="130" rx="80" ry="58" fill="#2b5c9e" />
      <ellipse cx="100" cy="130" rx="64" ry="44" fill="#3a78c4" />
      <path d="M100 94 L121 106 L121 130 L100 142 L79 130 L79 106 Z" fill="#2b5c9e" />
      <path d="M60 114 L79 106 L79 130 L60 138 Z" fill="#2b5c9e" />
      <path d="M140 114 L121 106 L121 130 L140 138 Z" fill="#2b5c9e" />
      {/* the crack: 껍질깨기 */}
      <path
        d="M130 88 L138 102 L130 110 L142 122 L134 134 L146 144"
        fill="none"
        stroke="#fbfaf6"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M154 80 L160 68 M162 88 L174 84 M158 98 L168 104" stroke="#f4b31f" strokeWidth="4" strokeLinecap="round" />
      {/* legs */}
      <ellipse cx="42" cy="168" rx="19" ry="12" fill="#7fc3e6" />
      <ellipse cx="158" cy="168" rx="19" ry="12" fill="#7fc3e6" />
      {/* head */}
      <circle cx="100" cy="76" r="40" fill="#8fd0ee" />
      {/* ponytail (tied behind the crown) */}
      <path d="M120 44 C128 30 142 30 148 42 C152 50 144 60 136 58 C142 48 134 40 120 44 Z" fill="#1d3f6e" />
      <circle cx="122" cy="45" r="5" fill="#f4b31f" />
      <path d="M78 42 C86 32 108 30 122 42" fill="none" stroke="#1d3f6e" strokeWidth="6" strokeLinecap="round" />
      {/* crown: 거북'왕' */}
      <path d="M76 40 L82 20 L92 32 L100 14 L108 32 L118 20 L124 40 Z" fill="#f4b31f" stroke="#c98a0a" strokeWidth="2" strokeLinejoin="round" />
      <rect x="76" y="38" width="48" height="7" rx="2" fill="#e09f12" />
      <circle cx="100" cy="18" r="3.5" fill="#e5484d" />
      <circle cx="84" cy="24" r="2.5" fill="#3a78c4" />
      <circle cx="116" cy="24" r="2.5" fill="#3a78c4" />
      {/* oval glasses */}
      <ellipse cx="84" cy="78" rx="13" ry="10" fill="#ffffff" stroke="#1b2a3a" strokeWidth="3" />
      <ellipse cx="116" cy="78" rx="13" ry="10" fill="#ffffff" stroke="#1b2a3a" strokeWidth="3" />
      <path d="M97 78 L103 78" stroke="#1b2a3a" strokeWidth="3" strokeLinecap="round" />
      <circle cx="87" cy="79" r="4" fill="#1b2a3a" />
      <circle cx="119" cy="79" r="4" fill="#1b2a3a" />
      <circle cx="89" cy="77" r="1.5" fill="#ffffff" />
      <circle cx="121" cy="77" r="1.5" fill="#ffffff" />
      {/* cheeks + confident smile */}
      <circle cx="72" cy="92" r="5" fill="#f7b2a0" opacity="0.8" />
      <circle cx="128" cy="92" r="5" fill="#f7b2a0" opacity="0.8" />
      <path d="M88 96 C96 104 104 104 112 96" fill="none" stroke="#1b2a3a" strokeWidth="3" strokeLinecap="round" />
      {/* game controller held in front */}
      <rect x="66" y="130" width="68" height="30" rx="14" fill="#1b2a3a" />
      <rect x="78" y="141" width="14" height="4" rx="2" fill="#fbfaf6" />
      <rect x="83" y="136" width="4" height="14" rx="2" fill="#fbfaf6" />
      <circle cx="112" cy="139" r="3.5" fill="#f4b31f" />
      <circle cx="120" cy="145" r="3.5" fill="#7fc3e6" />
      <circle cx="104" cy="145" r="3.5" fill="#f7b2a0" />
      <circle cx="112" cy="151" r="3.5" fill="#8fd0ee" />
      <ellipse cx="62" cy="144" rx="11" ry="9" fill="#7fc3e6" />
      <ellipse cx="138" cy="144" rx="11" ry="9" fill="#7fc3e6" />
    </svg>
  );
}
