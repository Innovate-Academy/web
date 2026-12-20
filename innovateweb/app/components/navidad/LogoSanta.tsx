import Image from "next/image";
import { NAVIDAD } from "./paleta";

export default function LogoSanta({
  size = 40,
  priority = false,
  className = "",
}: {
  size?: number;
  priority?: boolean;
  className?: string;
}) {
  const gorro = {
    rojo: NAVIDAD.rojo.base,
    rojoClaro: NAVIDAD.rojo.claro,
    blanco: NAVIDAD.nieve.brillo,
    decor: NAVIDAD.doradoBrillo,
    decorSuave: NAVIDAD.doradoBrilloSuave,
  };

  return (
    <span className={`relative inline-flex shrink-0 ${className}`} style={{ width: size, height: size }}>
      <Image
        src="/LogoInnovateAcademy.png"
        alt="Innovate Academy"
        width={size}
        height={size}
        className="rounded-md"
        priority={priority}
      />
      <svg
        aria-hidden="true"
        viewBox="0 0 72 58"
        className="pointer-events-none absolute -right-[24%] -top-[46%] h-auto w-[82%] -rotate-[16deg] drop-shadow-[0_2px_2px_rgba(80,20,20,0.22)]"
      >
        <path d="M12 43C13 28 22 13 37 8c10-4 21 1 25 10 2 5 1 10-3 13-2 1-4 1-5-1-3-7-9-10-15-10-9 0-14 10-16 23Z" fill={gorro.rojo} />
        <path d="M25 24c3-7 8-12 15-14" fill="none" stroke={gorro.rojoClaro} strokeWidth="2.2" strokeLinecap="round" opacity="0.75" />
        <circle cx="61" cy="29" r="7.5" fill={gorro.blanco} />
        <circle cx="61" cy="29" r="7.5" fill="none" stroke={gorro.decor} strokeWidth="1.2" />
        <path d="M56 27c2-2 5-2 7 0" fill="none" stroke={gorro.decorSuave} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M7 43c0-4 3-7 7-7h44c4 0 7 3 7 7v3c0 4-3 7-7 7H14c-4 0-7-3-7-7Z" fill={gorro.blanco} stroke={gorro.decor} strokeWidth="1.4" />
        <path d="M15 39c0 3-1 8-2 11M28 38c1 4 0 10-1 13M43 38c-1 4 0 10 1 13M57 39c-1 3 0 8 1 10" fill="none" stroke={gorro.decorSuave} strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
      </svg>
    </span>
  );
}
