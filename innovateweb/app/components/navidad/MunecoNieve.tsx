import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

export function MunecoNieve({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 100 130"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M31 82 10 68M10 68l-4-10M10 68l-9 1M69 82l21-14M90 68l4-10M90 68l9 1" stroke="#7b4a2e" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="50" cy="97" r="27" fill="#f8f0e1" stroke="#e2d3b9" strokeWidth="2.5" />
      <circle cx="50" cy="52" r="22" fill="#f8f0e1" stroke="#e2d3b9" strokeWidth="2.5" />
      <rect x="22" y="30" width="56" height="8" rx="4" fill="#1b3b5a" />
      <rect x="31" y="11" width="38" height="24" rx="5" fill="#1b3b5a" />
      <rect x="31" y="27" width="38" height="6" fill="#c72c3c" />
      <circle cx="42" cy="50" r="2.5" fill="#1b3b5a" />
      <circle cx="58" cy="50" r="2.5" fill="#1b3b5a" />
      <path d="M50 54l14 5-14 5-1-5Z" fill="#e8782f" />
      <g fill="#1b3b5a">
        <circle cx="43" cy="66" r="1.9" />
        <circle cx="50" cy="69" r="1.9" />
        <circle cx="57" cy="66" r="1.9" />
      </g>
      <path d="M29 71c13 7 29 7 42 0l2 8c-14 8-32 8-46 0Z" fill="#17836f" stroke="#0f5b4f" strokeWidth="1.8" />
      <path d="M59 77l10 1-3 21-9-3Z" fill="#157a68" stroke="#0f5b4f" strokeWidth="1.8" />
      <path d="M61 84l7 1M60 92l6 1" stroke="#2aa38c" strokeWidth="2" strokeLinecap="round" />
      <path d="M50 87l5 6-5 6-5-6Z" fill="#c72c3c" />
      <path d="M50 102l5 5-5 5-5-5Z" fill="#c72c3c" opacity="0.85" />
    </svg>
  );
}
