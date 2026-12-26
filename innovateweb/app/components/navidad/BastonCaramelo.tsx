import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

export function BastonCaramelo({ className = "", ...props }: IconoProps) {
  const d = "M26 123V45C26 26 41 13 54 23C62 29 62 42 53 48";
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
      <path d={d} stroke="#c72c3c" strokeWidth="13" strokeLinecap="butt" strokeDasharray="7 12" />
      <path d="M24 47c-8-6-14-1-11 5 2 5 8 4 11 0Z" fill="#17836f" stroke="#0f5b4f" strokeWidth="1.5" />
      <path d="M28 47c8-6 14-1 11 5-2 5-8 4-11 0Z" fill="#157a68" stroke="#0f5b4f" strokeWidth="1.5" />
      <circle cx="26" cy="48" r="3.5" fill="#0f6b5c" />
    </svg>
  );
}
