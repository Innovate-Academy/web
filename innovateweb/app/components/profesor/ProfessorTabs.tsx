"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/dashboard/profesor", label: "Resumen", exact: true },
  { href: "/dashboard/profesor/inscripciones", label: "Inscripciones" },
  { href: "/dashboard/profesor/profesores", label: "Profesores" },
  { href: "/dashboard/profesor/perfil", label: "Mi perfil" },
];

export default function ProfessorTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Secciones del panel"
      className="mt-6 grid grid-cols-2 gap-1 rounded-xl border border-border bg-white p-1.5 sm:flex sm:w-fit"
    >
      {TABS.map((tab) => {
        const activo = tab.exact
          ? pathname === tab.href
          : pathname.startsWith(tab.href);

        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={activo ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-center text-sm font-semibold transition-colors ${
              activo
                ? "bg-brand text-white"
                : "text-muted hover:bg-panel hover:text-foreground"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
