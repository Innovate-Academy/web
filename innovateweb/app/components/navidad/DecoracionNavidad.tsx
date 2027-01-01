"use client";

import { usePathname } from "next/navigation";
import {
  BolaNavidad,
  RamaAcebo,
} from "./index";

export default function DecoracionNavidad() {
  const pathname = usePathname();

  if (pathname?.startsWith("/panel-gestion-9x7")) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute top-0 left-0 right-0 z-[15] select-none hidden xl:block"
    >
      {/* Izquierda: rama con bolas colgando del borde superior */}
      <div className="absolute left-0 top-0 w-20">
        <RamaAcebo className="h-auto w-24 -translate-x-3 -translate-y-1 -rotate-12" />
        <div className="relative -mt-16 flex items-start justify-center">
          <BolaNavidad tono="rojo" className="navidad-sway h-24 w-auto" />
          <BolaNavidad
            tono="dorado"
            className="navidad-sway -ml-2 mt-8 h-20 w-auto"
            style={{ animationDelay: "1.4s" }}
          />
        </div>
      </div>

      {/* Derecha: rama con bolas colgando del borde superior */}
      <div className="absolute right-0 top-0 w-20">
        <RamaAcebo className="ml-auto h-auto w-24 translate-x-3 -translate-y-1 -scale-x-100 rotate-12" />
        <div className="relative -mt-16 flex items-start justify-center">
          <BolaNavidad
            tono="turquesa"
            className="navidad-sway h-[5rem] w-auto"
            style={{ animationDelay: "0.7s" }}
          />
          <BolaNavidad
            tono="rojo"
            className="navidad-sway -ml-2 mt-9 h-20 w-auto"
            style={{ animationDelay: "2.1s" }}
          />
        </div>
      </div>
    </div>
  );
}
