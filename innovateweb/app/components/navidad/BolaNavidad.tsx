import type { SVGProps } from "react";
import { NAVIDAD, type TonoBola } from "./paleta";

type IconoProps = SVGProps<SVGSVGElement>;

export function BolaNavidad({ tono = "rojo", className = "", ...props }: IconoProps & { tono?: TonoBola }) {
  const c = NAVIDAD[tono];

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
      <path d="M18 56c4-7 10-10 16-11" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" opacity="0.28" />
    </svg>
  );
}
