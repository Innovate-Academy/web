"use client";

import { usePathname } from "next/navigation";
import {
  BolaNavidad,
  CharamicoArbol,
  EstrellaNavidad,
  GalletaJengibre,
  MunecoNieve,
  RamaAcebo,
  RegaloNavidad,
} from "./Ornamentos";

/**
 * Adornos fijos en los márgenes laterales de la web (solo pantallas anchas).
 * No cambian el fondo ni bloquean clics; en móvil/tablet se ocultan y los
 * adornos quedan en el logo, la portada y el pie.
 */
export default function DecoracionNavidad() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] hidden select-none overflow-hidden xl:block"
    >
      {/* Esquina superior izquierda: rama de pino con bayas y bolas colgantes */}
      <div className="absolute left-0 top-0 w-16">
        <RamaAcebo className="h-auto w-20 -translate-x-3 -translate-y-1 -rotate-12" />
        <div className="relative -mt-14 flex items-start justify-center">
          <BolaNavidad
            tono="rojo"
            className="navidad-sway h-20 w-auto"
          />
          <BolaNavidad
            tono="dorado"
            className="navidad-sway -ml-2 mt-6 h-14 w-auto"
            style={{ animationDelay: "1.4s" }}
          />
        </div>
        <EstrellaNavidad className="navidad-twinkle absolute left-11 top-28 h-3.5 w-3.5 text-[#e8a63a]" />
      </div>

      {/* Esquina superior derecha */}
      <div className="absolute right-0 top-0 w-16">
        <RamaAcebo className="ml-auto h-auto w-20 translate-x-3 -translate-y-1 -scale-x-100 rotate-12" />
        <div className="relative -mt-14 flex items-start justify-center">
          <BolaNavidad
            tono="turquesa"
            className="navidad-sway h-[4.5rem] w-auto"
            style={{ animationDelay: "0.7s" }}
          />
          <BolaNavidad
            tono="rojo"
            className="navidad-sway -ml-2 mt-7 h-14 w-auto"
            style={{ animationDelay: "2.1s" }}
          />
        </div>
        <EstrellaNavidad className="navidad-twinkle absolute right-10 top-24 h-3 w-3 text-[#c72c3c]" />
      </div>

      {/* Margen izquierdo: galleta de jengibre */}
      <GalletaJengibre className="absolute left-0 top-[46%] h-auto w-14 -rotate-6" />

      {/* Margen derecho: muñeco de nieve */}
      <MunecoNieve className="absolute right-0 top-[40%] h-auto w-16 rotate-3" />

      {/* Esquina inferior izquierda: charamico pintado y regalo */}
      <div className="absolute bottom-3 left-0 h-24 w-16">
        <CharamicoArbol className="absolute bottom-0 left-0 h-auto w-12" />
        <RegaloNavidad className="absolute bottom-0 left-8 h-auto w-8" />
      </div>
    </div>
  );
}
