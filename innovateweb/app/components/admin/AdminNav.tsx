"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "/panel-gestion-9x7", label: "Resumen y catálogo", exact: true },
  { href: "/panel-gestion-9x7#alumnos", label: "Alumnos" },
  { href: "/panel-gestion-9x7#catalogo", label: "Cursos y packs" },
  { href: "/cursos", label: "Ver web" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);
  const [hash, setHash] = useState("");

  useEffect(() => {
    const updateHash = () => setHash(window.location.hash);
    updateHash();
    window.addEventListener("hashchange", updateHash);
    return () => window.removeEventListener("hashchange", updateHash);
  }, [pathname]);

  async function salir() {
    setSaliendo(true);

    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/panel-gestion-9x7/login");
      router.refresh();
    }
  }

  return (
    <nav
      aria-label="Secciones del back office"
      className="mt-6 flex flex-wrap items-center gap-1 rounded-xl border border-border bg-white p-1.5"
    >
      {LINKS.map((link) => {
        const activo = link.exact
          ? pathname === link.href && !hash
          : link.href.includes("#")
            ? pathname === link.href.split("#")[0] &&
              hash === `#${link.href.split("#")[1]}`
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={() =>
              setHash(
                link.href.includes("#")
                  ? `#${link.href.split("#")[1]}`
                  : ""
              )
            }
            aria-current={activo ? "page" : undefined}
            className={`whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-semibold transition-colors ${
              activo
                ? "bg-brand text-white"
                : "text-muted hover:bg-panel hover:text-foreground"
            }`}
          >
            {link.label}
          </Link>
        );
      })}

      <button
        type="button"
        onClick={salir}
        disabled={saliendo}
        className="ml-auto whitespace-nowrap rounded-lg px-3.5 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-panel hover:text-foreground disabled:opacity-60"
      >
        {saliendo ? "Saliendo…" : "Cerrar sesión"}
      </button>
    </nav>
  );
}
