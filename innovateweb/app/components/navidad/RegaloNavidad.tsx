import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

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
      <path d="M46 33C35 16 20 18 20 27C20 36 35 38 46 33Z" fill="#c72c3c" stroke="#9c2030" strokeWidth="2" />
      <path d="M54 33C65 16 80 18 80 27C80 36 65 38 54 33Z" fill="#c72c3c" stroke="#9c2030" strokeWidth="2" />
      <circle cx="50" cy="33" r="5" fill="#a52232" />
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
