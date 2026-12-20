import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

/**
 * Adornos navideños en estilo plano (rojo, verde turquesa, dorado y azul
 * marino), inspirados en la lámina de referencia. Todos son SVG y no
 * dependen de imágenes externas.
 */

export function RamaAcebo({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 140 100"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M8 88C38 75 74 54 130 16"
        stroke="#0f5b4f"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <g>
        <path d="M0 0C9-7 24-7 33 0C24 7 9 7 0 0Z" fill="#157a68" transform="translate(30 75) rotate(-74)" />
        <path d="M0 0C9-7 24-7 31 0C24 7 9 7 0 0Z" fill="#1d917b" transform="translate(30 75) rotate(16)" />
        <path d="M0 0C9-7 24-7 33 0C24 7 9 7 0 0Z" fill="#1d917b" transform="translate(44 67) rotate(-80)" />
        <path d="M0 0C9-7 24-7 32 0C24 7 9 7 0 0Z" fill="#157a68" transform="translate(44 67) rotate(10)" />
        <path d="M0 0C9-7 24-7 34 0C24 7 9 7 0 0Z" fill="#157a68" transform="translate(60 58) rotate(-72)" />
        <path d="M0 0C9-7 24-7 32 0C24 7 9 7 0 0Z" fill="#2aa38c" transform="translate(60 58) rotate(20)" />
        <path d="M0 0C9-7 24-7 33 0C24 7 9 7 0 0Z" fill="#1d917b" transform="translate(76 49) rotate(-78)" />
        <path d="M0 0C9-7 24-7 31 0C24 7 9 7 0 0Z" fill="#157a68" transform="translate(76 49) rotate(12)" />
        <path d="M0 0C9-7 24-7 32 0C24 7 9 7 0 0Z" fill="#0f6b5c" transform="translate(92 40) rotate(-70)" />
        <path d="M0 0C9-7 24-7 30 0C24 7 9 7 0 0Z" fill="#1d917b" transform="translate(92 40) rotate(18)" />
        <path d="M0 0C9-7 24-7 31 0C24 7 9 7 0 0Z" fill="#157a68" transform="translate(108 32) rotate(-74)" />
        <path d="M0 0C9-7 24-7 29 0C24 7 9 7 0 0Z" fill="#0f6b5c" transform="translate(108 32) rotate(14)" />
        <path d="M0 0C8-6 21-6 29 0C21 6 8 6 0 0Z" fill="#2aa38c" transform="translate(120 23) rotate(-32)" />
      </g>
      {/* Bayas rojas */}
      <g>
        <circle cx="55" cy="55" r="8" fill="#c72c3c" />
        <circle cx="68" cy="49" r="8.5" fill="#b32636" />
        <circle cx="62" cy="62" r="7" fill="#d83948" />
        <path
          d="M51 52c2-2 5-3 8-3M64 45c2-2 5-2 8-1"
          stroke="#ef6b77"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>
      {/* Bolitas doradas */}
      <g fill="#e8a63a">
        <circle cx="92" cy="34" r="4.5" />
        <circle cx="102" cy="27" r="3.5" />
        <circle cx="84" cy="42" r="3" />
      </g>
      <g fill="#f6d27f">
        <circle cx="91" cy="32.5" r="1.5" />
        <circle cx="101" cy="26" r="1.2" />
      </g>
    </svg>
  );
}

const PALETAS_BOLA = {
  rojo: {
    base: "#c72c3c",
    oscuro: "#9c2030",
    claro: "#e35a65",
    patron: "#f7e7c8",
    acento: "#e8a63a",
  },
  turquesa: {
    base: "#17836f",
    oscuro: "#0f5b4f",
    claro: "#33a38d",
    patron: "#f7e7c8",
    acento: "#e8a63a",
  },
  dorado: {
    base: "#e8a63a",
    oscuro: "#c98728",
    claro: "#f4c15d",
    patron: "#fff7e8",
    acento: "#c72c3c",
  },
} as const;

export function BolaNavidad({
  tono = "rojo",
  className = "",
  ...props
}: IconoProps & { tono?: keyof typeof PALETAS_BOLA }) {
  const c = PALETAS_BOLA[tono];

  return (
    <svg
      viewBox="0 0 64 126"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M32 0v25" stroke="#b88a3a" strokeWidth="2" />
      <circle cx="32" cy="26" r="4" fill="none" stroke="#e8a63a" strokeWidth="2.5" />
      <rect x="23" y="24" width="18" height="9" rx="2.5" fill="#e8a63a" />
      <path d="M25 28h14" stroke="#c98728" strokeWidth="1.5" strokeLinecap="round" />
      <ellipse cx="32" cy="73" rx="25" ry="37" fill={c.base} stroke={c.oscuro} strokeWidth="2.5" />
      <ellipse cx="32" cy="73" rx="19.5" ry="30.5" fill="none" stroke={c.patron} strokeWidth="1.3" opacity="0.55" />
      <path d="M32 44 43 60 32 73 21 60Z" fill={c.patron} opacity="0.92" />
      <path d="M32 73 43 86 32 102 21 86Z" fill={c.patron} opacity="0.92" />
      <circle cx="32" cy="60" r="3.6" fill={c.acento} />
      <circle cx="32" cy="86" r="3.6" fill={c.acento} />
      <circle cx="32" cy="42" r="2" fill={c.patron} />
      <circle cx="32" cy="104" r="2" fill={c.patron} />
      <circle cx="17" cy="73" r="2" fill={c.patron} />
      <circle cx="47" cy="73" r="2" fill={c.patron} />
      <path
        d="M18 56c4-7 10-10 16-11"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.28"
      />
    </svg>
  );
}

export function EstrellaNavidad({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="currentColor"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M20 2c1.8 10.5 6.5 15.2 17 17-10.5 1.8-15.2 6.5-17 17-1.8-10.5-6.5-15.2-17-17C13.5 17.2 18.2 12.5 20 2Z" />
      <circle cx="31" cy="8" r="1.9" opacity="0.75" />
      <circle cx="9" cy="31" r="1.4" opacity="0.75" />
    </svg>
  );
}

export function BastonCaramelo({ className = "", ...props }: IconoProps) {
  const d =
    "M26 123V45C26 26 41 13 54 23C62 29 62 42 53 48";
  return (
    <svg
      viewBox="0 0 64 128"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d={d} stroke="#d9c5a8" strokeWidth="16" strokeLinecap="round" />
      <path d={d} stroke="#fffaf0" strokeWidth="13" strokeLinecap="round" />
      <path
        d={d}
        stroke="#c72c3c"
        strokeWidth="13"
        strokeLinecap="butt"
        strokeDasharray="7 12"
      />
      {/* Lazo verde */}
      <path
        d="M24 47c-8-6-14-1-11 5 2 5 8 4 11 0Z"
        fill="#17836f"
        stroke="#0f5b4f"
        strokeWidth="1.5"
      />
      <path
        d="M28 47c8-6 14-1 11 5-2 5-8 4-11 0Z"
        fill="#157a68"
        stroke="#0f5b4f"
        strokeWidth="1.5"
      />
      <circle cx="26" cy="48" r="3.5" fill="#0f6b5c" />
    </svg>
  );
}

export function GalletaJengibre({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 100 124"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path
        d="M50 9C39 9 31 17 31 28C31 34 34 39 38 42L21 47C10 51 7 62 15 68C21 73 31 71 41 65L41 81C35 89 28 99 30 108C33 118 47 116 50 105C53 116 67 118 70 108C72 99 65 89 59 81L59 65C69 71 79 73 85 68C93 62 90 51 79 47L62 42C66 39 69 34 69 28C69 17 61 9 50 9Z"
        fill="#9a5534"
        stroke="#7b3f22"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Lazo rosa */}
      <path
        d="M50 13c-5-5-11-4-11 2 0 4 6 5 11 1Z"
        fill="#e87a8a"
        stroke="#c95b6c"
        strokeWidth="1.2"
      />
      <path
        d="M50 13c5-5 11-4 11 2 0 4-6 5-11 1Z"
        fill="#e87a8a"
        stroke="#c95b6c"
        strokeWidth="1.2"
      />
      <circle cx="50" cy="15" r="3" fill="#d65d70" />
      {/* Glaseado */}
      <g fill="#fffaf0">
        <circle cx="43" cy="26" r="2.3" />
        <circle cx="57" cy="26" r="2.3" />
        <circle cx="50" cy="53" r="3.1" />
        <circle cx="50" cy="67" r="3.1" />
      </g>
      <path
        d="M44 32c3 3 9 3 12 0"
        stroke="#fffaf0"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g
        stroke="#fffaf0"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.9"
      >
        <path d="M20 56l6 3M80 56l-6 3M38 101l5 2M62 101l-5 2" />
        <path d="M31 63c3 0 5 2 6 4M69 63c-3 0-5 2-6 4" />
      </g>
    </svg>
  );
}

export function MunecoNieve({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 100 130"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Brazos de rama */}
      <path
        d="M31 82 10 68M10 68l-4-10M10 68l-9 1M69 82l21-14M90 68l4-10M90 68l9 1"
        stroke="#7b4a2e"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Cuerpo */}
      <circle cx="50" cy="97" r="27" fill="#f8f0e1" stroke="#e2d3b9" strokeWidth="2.5" />
      {/* Cabeza */}
      <circle cx="50" cy="52" r="22" fill="#f8f0e1" stroke="#e2d3b9" strokeWidth="2.5" />
      {/* Sombrero */}
      <rect x="22" y="30" width="56" height="8" rx="4" fill="#1b3b5a" />
      <rect x="31" y="11" width="38" height="24" rx="5" fill="#1b3b5a" />
      <rect x="31" y="27" width="38" height="6" fill="#c72c3c" />
      {/* Cara */}
      <circle cx="42" cy="50" r="2.5" fill="#1b3b5a" />
      <circle cx="58" cy="50" r="2.5" fill="#1b3b5a" />
      <path d="M50 54l14 5-14 5-1-5Z" fill="#e8782f" />
      <g fill="#1b3b5a">
        <circle cx="43" cy="66" r="1.9" />
        <circle cx="50" cy="69" r="1.9" />
        <circle cx="57" cy="66" r="1.9" />
      </g>
      {/* Bufanda */}
      <path
        d="M29 71c13 7 29 7 42 0l2 8c-14 8-32 8-46 0Z"
        fill="#17836f"
        stroke="#0f5b4f"
        strokeWidth="1.8"
      />
      <path
        d="M59 77l10 1-3 21-9-3Z"
        fill="#157a68"
        stroke="#0f5b4f"
        strokeWidth="1.8"
      />
      <path d="M61 84l7 1M60 92l6 1" stroke="#2aa38c" strokeWidth="2" strokeLinecap="round" />
      {/* Botones */}
      <path d="M50 87l5 6-5 6-5-6Z" fill="#c72c3c" />
      <path d="M50 102l5 5-5 5-5-5Z" fill="#c72c3c" opacity="0.85" />
    </svg>
  );
}

export function CharamicoArbol({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 90 112"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {/* Tronco */}
      <rect x="38" y="91" width="14" height="15" rx="2.5" fill="#7b4a2e" stroke="#5f361f" strokeWidth="2" />
      {/* Árbol de madera pintada (charamico) */}
      <path
        d="M45 5 63 33H54L70 59H59L78 90H12L31 59H20L36 33H27Z"
        fill="#17836f"
        stroke="#0f5b4f"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M45 11l4 8h-8Z" fill="#e8a63a" />
      {/* Bandas y motivos pintados a mano */}
      <path
        d="M32 41c8 4 18 4 26 0M26 66c12 5 26 5 38 0M18 82c17 6 37 6 54 0"
        stroke="#f7e7c8"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M36 48c6 3 12 3 18 0M30 74c10 4 20 4 30 0"
        stroke="#c72c3c"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <g fill="#e8a63a">
        <circle cx="44" cy="27" r="2.6" />
        <circle cx="28" cy="55" r="2.4" />
        <circle cx="60" cy="55" r="2.4" />
        <circle cx="44" cy="84" r="2.4" />
      </g>
      <g fill="#fff7e8">
        <circle cx="53" cy="26" r="1.6" />
        <circle cx="38" cy="52" r="1.6" />
        <circle cx="52" cy="52" r="1.6" />
        <circle cx="30" cy="87" r="1.6" />
        <circle cx="60" cy="87" r="1.6" />
      </g>
      <g fill="#e8782f">
        <circle cx="36" cy="34" r="1.7" />
        <circle cx="54" cy="34" r="1.7" />
        <circle cx="44" cy="62" r="1.8" />
      </g>
    </svg>
  );
}

export function RegaloNavidad({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="20" y="42" width="60" height="48" rx="4" fill="#17836f" stroke="#0f5b4f" strokeWidth="2.5" />
      <rect x="15" y="32" width="70" height="16" rx="4" fill="#1f9a83" stroke="#0f5b4f" strokeWidth="2.5" />
      <rect x="44" y="32" width="12" height="58" fill="#c72c3c" />
      {/* Lazo */}
      <path
        d="M46 33C35 16 20 18 20 27C20 36 35 38 46 33Z"
        fill="#c72c3c"
        stroke="#9c2030"
        strokeWidth="2"
      />
      <path
        d="M54 33C65 16 80 18 80 27C80 36 65 38 54 33Z"
        fill="#c72c3c"
        stroke="#9c2030"
        strokeWidth="2"
      />
      <circle cx="50" cy="33" r="5" fill="#a52232" />
      {/* Motivos */}
      <g fill="#f7e7c8">
        <path d="M30 54l2.4 4.4L37 60l-4.6 1.6L30 66l-2.4-4.4L23 60l4.6-1.6Z" />
        <path d="M70 54l2.4 4.4L77 60l-4.6 1.6L70 66l-2.4-4.4L63 60l4.6-1.6Z" />
        <circle cx="30" cy="78" r="2.2" />
        <circle cx="70" cy="78" r="2.2" />
      </g>
      <g fill="#e8a63a">
        <circle cx="38" cy="46" r="1.7" />
        <circle cx="62" cy="46" r="1.7" />
        <circle cx="38" cy="72" r="1.5" />
        <circle cx="62" cy="72" r="1.5" />
      </g>
    </svg>
  );
}
