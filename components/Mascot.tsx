/**
 * 거북왕 mascot: a rookie turtle poking out of a cracking shell, with a ponytail,
 * oval glasses and a game controller. Only basic SVG shapes are used so the same
 * component renders in the browser and inside next/og ImageResponse (satori).
 */
export function Mascot({ size = 160, title = "거북왕 마스코트" }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* shell */}
      <ellipse cx="100" cy="128" rx="78" ry="58" fill="#2f8a6f" />
      <ellipse cx="100" cy="128" rx="62" ry="44" fill="#3fa987" />
      <path d="M100 92 L120 104 L120 128 L100 140 L80 128 L80 104 Z" fill="#2f8a6f" />
      <path d="M62 112 L80 104 L80 128 L62 136 Z" fill="#2f8a6f" />
      <path d="M138 112 L120 104 L120 128 L138 136 Z" fill="#2f8a6f" />
      {/* the crack: 껍질깨기 */}
      <path
        d="M128 86 L136 100 L128 108 L140 120 L132 132 L144 142"
        fill="none"
        stroke="#fbfaf6"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M152 78 L158 66 M160 86 L172 82 M156 96 L166 102" stroke="#f4a21f" strokeWidth="4" strokeLinecap="round" />
      {/* legs */}
      <ellipse cx="44" cy="166" rx="18" ry="12" fill="#6fcf9f" />
      <ellipse cx="156" cy="166" rx="18" ry="12" fill="#6fcf9f" />
      {/* head */}
      <circle cx="100" cy="74" r="40" fill="#8ddcb3" />
      {/* ponytail */}
      <path d="M118 44 C126 30 140 30 146 42 C150 50 142 60 134 58 C140 48 132 40 118 44 Z" fill="#1f6f5c" />
      <circle cx="120" cy="45" r="5" fill="#f4a21f" />
      <path d="M78 40 C86 30 108 28 122 40" fill="none" stroke="#1f6f5c" strokeWidth="6" strokeLinecap="round" />
      {/* oval glasses */}
      <ellipse cx="84" cy="76" rx="13" ry="10" fill="#ffffff" stroke="#1b2a26" strokeWidth="3" />
      <ellipse cx="116" cy="76" rx="13" ry="10" fill="#ffffff" stroke="#1b2a26" strokeWidth="3" />
      <path d="M97 76 L103 76" stroke="#1b2a26" strokeWidth="3" strokeLinecap="round" />
      <circle cx="87" cy="77" r="4" fill="#1b2a26" />
      <circle cx="119" cy="77" r="4" fill="#1b2a26" />
      <circle cx="89" cy="75" r="1.5" fill="#ffffff" />
      <circle cx="121" cy="75" r="1.5" fill="#ffffff" />
      {/* cheeks + smile */}
      <circle cx="72" cy="90" r="5" fill="#f7b2a0" opacity="0.8" />
      <circle cx="128" cy="90" r="5" fill="#f7b2a0" opacity="0.8" />
      <path d="M90 94 C96 101 104 101 110 94" fill="none" stroke="#1b2a26" strokeWidth="3" strokeLinecap="round" />
      {/* game controller held in front */}
      <rect x="66" y="128" width="68" height="30" rx="14" fill="#1b2a26" />
      <rect x="78" y="139" width="14" height="4" rx="2" fill="#fbfaf6" />
      <rect x="83" y="134" width="4" height="14" rx="2" fill="#fbfaf6" />
      <circle cx="112" cy="137" r="3.5" fill="#f4a21f" />
      <circle cx="120" cy="143" r="3.5" fill="#6fcf9f" />
      <circle cx="104" cy="143" r="3.5" fill="#f7b2a0" />
      <circle cx="112" cy="149" r="3.5" fill="#8ddcb3" />
      <ellipse cx="62" cy="142" rx="11" ry="9" fill="#6fcf9f" />
      <ellipse cx="138" cy="142" rx="11" ry="9" fill="#6fcf9f" />
    </svg>
  );
}
