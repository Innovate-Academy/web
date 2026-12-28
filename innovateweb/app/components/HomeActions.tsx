"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const PRIMARY =
  "inline-flex w-full items-center justify-center rounded-xl bg-brand px-5 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-14px_rgba(59,130,246,0.9)] transition-colors hover:bg-brand-hover sm:w-auto sm:py-3";
const SECONDARY =
  "inline-flex w-full items-center justify-center rounded-xl border border-border bg-white px-5 py-3.5 text-sm font-semibold text-foreground transition-colors hover:border-brand/30 hover:bg-panel sm:w-auto sm:py-3";
const LOGIN =
  "hidden items-center justify-center rounded-xl border border-border bg-white px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:border-brand/30 hover:bg-panel md:inline-flex";

export default function HomeActions() {
  const [mostrarLogin, setMostrarLogin] = useState(true);

  useEffect(() => {
    let activo = true;

    fetch("/api/auth/session", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { user?: unknown }) => {
        if (activo) setMostrarLogin(!data.user);
      })
      .catch(() => {
        if (activo) setMostrarLogin(true);
      });

    return () => {
      activo = false;
    };
  }, []);

  return (
    <div className="mt-6 flex flex-col gap-3 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center">
      <Link href="/cursos" className={PRIMARY}>
        Ver cursos
      </Link>
      {mostrarLogin ? (
        <Link href="/login" className={LOGIN}>
          Iniciar sesión con Google
        </Link>
      ) : null}
      <Link href="/postula" className={SECONDARY}>
        Únete a nuestro Equipo
      </Link>
    </div>
  );
}
