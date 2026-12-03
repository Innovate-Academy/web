import type { Metadata } from "next";
import Link from "next/link";
import { getStudentEnrollments } from "../lib/repository";
import { getSession } from "../lib/session";
import MiCursoClient from "./MiCursoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Mi Curso",
  robots: { index: false, follow: false },
};

export default async function MiCursoPage() {
  const user = await getSession();

  if (!user) {
    return (
      <main className="mx-auto max-w-md px-6 py-20 text-center">
        <div className="rounded-2xl border border-border bg-white p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Área del alumno
          </p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Inicia sesión para entrar en Mi Curso
          </h1>
          <p className="mt-3 text-sm text-muted">
            Accede con tu cuenta de la web para ver tus matrículas reales, tu calendario de clases, el enlace de Google Meet y el canal del grupo.
          </p>
          <Link
            href="/login?next=/mi-curso"
            className="mt-6 inline-block w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  const rows = await getStudentEnrollments(user.email);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Mi Curso · {user.email}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Tus matrículas y aulas en directo
          </h1>
        </div>
        <div className="flex gap-2">
          <Link
            href="/configuracion"
            className="rounded-lg border border-border bg-white px-4 py-2 text-xs font-semibold text-foreground hover:bg-gray-50"
          >
            Configuración
          </Link>
          <Link
            href="/cursos"
            className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            Ver catálogo
          </Link>
        </div>
      </div>

      <MiCursoClient initialRows={rows} />
    </main>
  );
}
