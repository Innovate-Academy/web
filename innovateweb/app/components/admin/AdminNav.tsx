"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const LINKS = [
  { href: "/admin", label: "Cursos", exact: true },
  { href: "/admin/cursos/nuevo", label: "Nuevo curso" },
  { href: "/cursos", label: "Ver web" },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [saliendo, setSaliendo] = useState(false);

  async function salir() {
    setSaliendo(true);

    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      router.replace("/admin/login");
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
          ? pathname === link.href
          : pathname.startsWith(link.href);

        return (
          <Link
            key={link.href}
            href={link.href}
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
