/**
 * Brytande våg i heron. Egen ritad SVG (ingen bild, inget lånat material).
 * Färgen byts i samma takt som rubrikens ord tänds (4 s varv, se .hero-word i globals.css).
 * Vid "minska rörelse" står vågen still i surfblått.
 */
export function HeroWave() {
  return (
    <svg
      className="hero-wave pointer-events-none absolute bottom-0 h-[170px] sm:h-[220px] md:h-[260px]"
      style={{ left: "-8%", width: "116%" }}
      viewBox="0 0 1200 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* Dyningen bakom, mörkare och i otakt. */}
      <g className="hero-wave-back">
        <path
          className="hero-wave-fill-back"
          d="M0 300 C180 280 320 262 460 272 C620 284 760 252 900 258 C1040 264 1120 284 1200 280 L1200 400 L0 400 Z"
        />
      </g>
      {/* Vågen som bryter: vass topp och en läpp som kastas framåt. */}
      <g className="hero-wave-front">
        <path
          className="hero-wave-fill"
          d="M0 352 C200 346 390 318 530 254 C615 214 665 150 718 110 L738 98 C800 108 858 146 902 214 C874 184 838 172 816 184 C800 232 842 290 916 316 C1010 342 1110 348 1200 350 L1200 400 L0 400 Z"
        />
      </g>
    </svg>
  );
}
