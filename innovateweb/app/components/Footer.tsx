import Link from "next/link";
import { LEGAL_INFO, titularLegal } from "../lib/legal";
import SocialLinks from "./SocialLinks";
import LogoSanta from "./navidad/LogoSanta";
import {
  EstrellaNavidad,
  RamaAcebo,
} from "./navidad/Ornamentos";

const ACADEMIA = [
  { href: "/cursos", label: "Cursos" },
  { href: "/mi-curso", label: "Mi Curso" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
  { href: "/soporte", label: "Soporte y ayuda" },
  { href: "/postula", label: "Postulaciones" },
  { href: "/familias", label: "Familias y menores" },
];

const LEGAL = [
  { href: "/aviso-legal", label: "Aviso legal" },
  { href: "/terminos-servicios", label: "Condiciones de contratación" },
  { href: "/privacidad", label: "Política de privacidad" },
  { href: "/cookies", label: "Política de cookies" },
  { href: "/desistimiento", label: "Desistimiento y reembolsos" },
  { href: "/soporte#reclamaciones", label: "Reclamaciones" },
];

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-border bg-white">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-border/70 pb-6">
          <RamaAcebo className="h-7 w-12 -rotate-12" />
          <p className="font-serif text-lg font-bold italic tracking-tight text-[#b32636]">
            Felices Fiestas
          </p>
          <EstrellaNavidad className="navidad-twinkle h-4 w-4 text-[#e8a63a]" />
          <RamaAcebo className="h-7 w-12 -scale-x-100 rotate-12" />
        </div>

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoSanta size={36} />
              <span className="text-base font-semibold">Innovate Academy</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Academia de programación y creación tecnológica en directo por Google Meet.
            </p>
            <div className="mt-4 space-y-1 text-[11px] text-muted">
              <p className="font-semibold text-foreground">{titularLegal}</p>
              {LEGAL_INFO.nif ? <p>NIF/CIF: {LEGAL_INFO.nif}</p> : null}
              {LEGAL_INFO.domicilio ? <p>{LEGAL_INFO.domicilio}</p> : null}
              <p>
                Contacto:{" "}
                <a
                  href={`mailto:${LEGAL_INFO.email}`}
                  className="font-medium text-brand hover:text-brand-hover"
                >
                  {LEGAL_INFO.email}
                </a>
              </p>
              <p>© 2026 {LEGAL_INFO.nombreComercial}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider">Academia</h3>
            <ul className="mt-4 flex flex-col gap-2 text-xs text-muted">
              {ACADEMIA.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-foreground">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider">Redes</h3>
            <SocialLinks />
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider">Legal</h3>
            <ul className="mt-4 flex flex-col gap-2 text-xs text-muted">
              {LEGAL.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:text-foreground">
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
