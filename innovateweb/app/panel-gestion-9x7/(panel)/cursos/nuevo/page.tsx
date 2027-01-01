import Link from "next/link";
import CursoForm from "@/app/components/admin/CursoForm";
import { listarProfesoresOpciones } from "@/app/lib/admin-data";

export const dynamic = "force-dynamic";

export default async function NuevoCursoPage() {
  const profesores = await listarProfesoresOpciones().catch(() => []);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Añadir un curso
          </h2>
          <p className="mt-1 text-sm text-muted">
            Se publicará en el catálogo según la disponibilidad que marques.
          </p>
        </div>
        <Link
          href="/panel-gestion-9x7"
          className="text-sm font-semibold text-brand hover:underline"
        >
          Volver al listado
        </Link>
      </div>

      <div className="mt-4">
        <CursoForm modo="crear" profesores={profesores} />
      </div>
    </div>
  );
}
