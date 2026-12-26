import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

export function GalletaJengibre({ className = "", ...props }: IconoProps) {
  return (
    <svg
      viewBox="0 0 100 124"
      fill="none"
      aria-hidden="true"
      className={className}
      {...props}
    >
      <path d="M50 9C39 9 31 17 31 28C31 34 34 39 38 42L21 47C10 51 7 62 15 68C21 73 31 71 41 65L41 81C35 89 28 99 30 108C33 118 47 116 50 105C53 116 67 118 70 108C72 99 65 89 59 81L59 65C69 71 79 73 85 68C93 62 90 51 79 47L62 42C66 39 69 34 69 28C69 17 61 9 50 9Z" fill="#9a5534" stroke="#7b3f22" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M50 13c-5-5-11-4-11 2 0 4 6 5 11 1Z" fill="#e87a8a" stroke="#c95b6c" strokeWidth="1.2" />
      <path d="M50 13c5-5 11-4 11 2 0 4-6 5-11 1Z" fill="#e87a8a" stroke="#c95b6c" strokeWidth="1.2" />
      <circle cx="50" cy="15" r="3" fill="#d65d70" />
      <g fill="#fffaf0">
        <circle cx="43" cy="26" r="2.3" />
        <circle cx="57" cy="26" r="2.3" />
        <circle cx="50" cy="53" r="3.1" />
        <circle cx="50" cy="67" r="3.1" />
      </g>
      <path d="M44 32c3 3 9 3 12 0" stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" />
      <g stroke="#fffaf0" strokeWidth="2" strokeLinecap="round" opacity="0.9">
        <path d="M20 56l6 3M80 56l-6 3M38 101l5 2M62 101l-5 2" />
        <path d="M31 63c3 0 5 2 6 4M69 63c-3 0-5 2-6 4" />
      </g>
    </svg>
  );
}
