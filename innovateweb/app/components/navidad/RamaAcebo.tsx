import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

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
      <g>
        <circle cx="55" cy="55" r="8" fill="#c72c3c" />
        <circle cx="68" cy="49" r="8.5" fill="#b32636" />
        <circle cx="62" cy="62" r="7" fill="#d83948" />
        <path d="M51 52c2-2 5-3 8-3M64 45c2-2 5-2 8-1" stroke="#ef6b77" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
      </g>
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
