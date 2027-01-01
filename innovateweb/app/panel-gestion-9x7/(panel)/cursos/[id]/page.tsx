import Link from "next/link";
import { notFound } from "next/navigation";
import CursoForm from "@/app/components/admin/CursoForm";
import EliminarCursoButton from "@/app/components/admin/EliminarCursoButton";
import ProgramaEditor from "@/app/components/admin/ProgramaEditor";
import {
  listarProfesoresOpciones,
  listarProgramaAdmin,
  obtenerCursoAdmin,
} from "@/app/lib/admin-data";
import { mensajeErrorAdmin } from "@/app/lib/supabase-admin";
import type { CursoAdmin, ModuloAdmin, ProfesorOpcion } from "@/app/lib/admin-cursos";

export const dynamic = "force-dynamic";

export default async function EditarCursoPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: bruto } = await params;
  const id = Number(bruto);

  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  let curso: CursoAdmin | null = null;
  let modulos: ModuloAdmin[] = [];
  let profesores: ProfesorOpcion[] = [];
  let error: string | null = null;

  try {
    curso = await obtenerCursoAdmin(id);

    if (curso) {
      [modulos, profesores] = await Promise.all([
        listarProgramaAdmin(id),
        listarProfesoresOpciones(),
      ]);
    }
  } catch (err) {
    error = mensajeErrorAdmin(err);
  }

  if (error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
        <p className="font-semibold">No se pudo cargar el curso.</p>
        <p className="mt-2 text-xs">{error}</p>
        <p className="mt-3 text-xs">
          Configura{" "}
          <code className="rounded bg-white px-1 py-0.5 text-[11px]">
            SUPABASE_SERVICE_ROLE_KEY
          </code>{" "}
          en Vercel y vuelve a desplegar.
        </p>
        <Link
          href="/panel-gestion-9x7"
          className="mt-3 inline-block text-sm font-semibold text-brand hover:underline"
        >
          Volver al listado
        </Link>
      </div>
    );
  }

  if (!curso) {
    notFound();
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Editar «{curso.nombre}»
          </h2>
          <p className="mt-1 text-sm text-muted">
            Cambia la información, el precio, la disponibilidad y el programa.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link
            href={`/cursos/${curso.slug}/programa`}
            target="_blank"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Ver ficha pública ↗
          </Link>
          <Link
            href="/panel-gestion-9x7"
            className="text-sm font-semibold text-brand hover:underline"
          >
            Volver al listado
          </Link>
        </div>
      </div>

      <div className="mt-4">
        <CursoForm modo="editar" curso={curso} profesores={profesores} />
      </div>

      <ProgramaEditor cursoId={curso.id} modulos={modulos} />

      <EliminarCursoButton
        id={curso.id}
        nombre={curso.nombre}
        slug={curso.slug}
      />
    </div>
  );
}
