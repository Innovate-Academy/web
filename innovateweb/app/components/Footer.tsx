import Link from "next/link";
import { LEGAL_INFO, titularLegal } from "../lib/legal";
import SocialLinks from "./SocialLinks";
import LogoSanta from "./navidad/LogoSanta";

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
    <footer className="border-t border-border bg-white">
      <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-10">
        <div className="grid gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <LogoSanta size={36} />
              <span className="text-base font-semibold">Innovate Academy</span>
            </div>
            <p className="mt-3 max-w-xs text-[13px] leading-relaxed text-muted sm:text-xs">
              Academia de programación y creación tecnológica en directo por Google Meet.
            </p>
            <div className="mt-4 space-y-1.5 text-xs text-muted sm:text-[11px]">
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
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground/80">
              Academia
            </h3>
            <ul className="mt-3.5 flex flex-col gap-2.5 text-[13px] text-muted sm:gap-2 sm:text-xs">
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
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground/80">
              Redes
            </h3>
            <SocialLinks />
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-foreground/80">
              Legal
            </h3>
            <ul className="mt-3.5 flex flex-col gap-2.5 text-[13px] text-muted sm:gap-2 sm:text-xs">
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
