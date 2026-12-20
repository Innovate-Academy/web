import type { SVGProps } from "react";

type IconoProps = SVGProps<SVGSVGElement>;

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
