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
} from "./index";

export default function DecoracionNavidad() {
  const pathname = usePathname();

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[15] select-none overflow-hidden hidden xl:block"
    >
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
        <EstrellaNavidad className="navidad-twinkle absolute left-12 top-32 h-4 w-4" style={{ color: "#e8a63a" }} />
      </div>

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
        <EstrellaNavidad className="navidad-twinkle absolute right-11 top-28 h-[3.5rem] w-[3.5rem]" style={{ color: "#c72c3c" }} />
      </div>

      <GalletaJengibre className="absolute left-0 top-[46%] h-auto w-16 -rotate-6" />
      <MunecoNieve className="absolute right-0 top-[40%] h-auto w-20 rotate-3" />

      <div className="absolute bottom-3 left-0 h-28 w-20">
        <CharamicoArbol className="absolute bottom-0 left-0 h-auto w-14" />
        <RegaloNavidad className="absolute bottom-0 left-10 h-auto w-10" />
      </div>
    </div>
  );
}
