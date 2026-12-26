import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

export function CharamicoArbol({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 90 112"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <rect x="38" y="91" width="14" height="15" rx="2.5" fill="#7b4a2e" stroke="#5f361f" strokeWidth="2" />
      <path d="M45 5 63 33H54L70 59H59L78 90H12L31 59H20L36 33H27Z" fill="#17836f" stroke="#0f5b4f" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M45 11l4 8h-8Z" fill="#e8a63a" />
      <path d="M32 41c8 4 18 4 26 0M26 66c12 5 26 5 38 0M18 82c17 6 37 6 54 0" stroke="#f7e7c8" strokeWidth="4" strokeLinecap="round" />
      <path d="M36 48c6 3 12 3 18 0M30 74c10 4 20 4 30 0" stroke="#c72c3c" strokeWidth="3.5" strokeLinecap="round" />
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
