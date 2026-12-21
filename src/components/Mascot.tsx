/** De mascotte uit het prototype: een rond vosje met een ster. */
export function Mascot({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 220 200" aria-hidden="true">
      <ellipse cx="110" cy="186" rx="70" ry="10" fill="rgba(0,0,0,.15)" />
      <path d="M48 52 L70 104 L38 100Z" fill="#ff8a3d" />
      <path d="M52 62 L66 98 L46 96Z" fill="#ffe0c2" />
      <path d="M172 52 L150 104 L182 100Z" fill="#ff8a3d" />
      <path d="M168 62 L154 98 L174 96Z" fill="#ffe0c2" />
      <ellipse cx="110" cy="122" rx="74" ry="64" fill="#ff8a3d" />
      <path d="M52 132 Q110 210 168 132 Q150 170 110 172 Q70 170 52 132Z" fill="#fff4e8" />
      <ellipse cx="84" cy="118" rx="12" ry="14" fill="#17324d" />
      <circle cx="88" cy="113" r="4.5" fill="#fff" />
      <ellipse cx="136" cy="118" rx="12" ry="14" fill="#17324d" />
      <circle cx="140" cy="113" r="4.5" fill="#fff" />
      <ellipse cx="110" cy="140" rx="8" ry="6" fill="#17324d" />
      <path d="M98 150 Q110 160 122 150" stroke="#17324d" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="66" cy="140" r="8" fill="#ff6f6f" opacity=".5" />
      <circle cx="154" cy="140" r="8" fill="#ff6f6f" opacity=".5" />
      <g transform="translate(176 40) rotate(12)">
        <path
          d="M0 -26 L7.6 -8 L26 -8 L11 4 L16 22 L0 11 L-16 22 L-11 4 L-26 -8 L-7.6 -8Z"
          fill="#ffd23f"
          stroke="#e0a800"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <text x="0" y="7" textAnchor="middle" fontFamily="Fredoka,sans-serif" fontWeight="700" fontSize="18" fill="#17324d">
          ×
        </text>
      </g>
    </svg>
  )
}

export function Star({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" aria-hidden="true">
      <path
        d="M60 8 L75 42 L112 44 L83 68 L93 106 L60 85 L27 106 L37 68 L8 44 L45 42Z"
        fill="#ffd23f"
        stroke="#e0a800"
        strokeWidth="5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
