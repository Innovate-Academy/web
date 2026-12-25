import Link from "next/link";
import ActualizarChatbotButton from "@/app/components/admin/ActualizarChatbotButton";
import {
  listarCursosAdmin,
  listarProfesoresOpciones,
} from "@/app/lib/admin-data";
import { deployHookConfigurado } from "@/app/lib/admin-deploy";
import { mensajeErrorAdmin } from "@/app/lib/supabase-admin";
import type { CursoAdmin, ProfesorOpcion } from "@/app/lib/admin-cursos";

export const dynamic = "force-dynamic";

const AVISOS: Record<string, string> = {
  creado:
    "Curso creado. El catálogo ya lo muestra y el chatbot se actualizará con el siguiente despliegue.",
  guardado:
    "Cambios guardados. El catálogo ya los muestra y el chatbot se actualizará con el siguiente despliegue.",
  eliminado: "Curso eliminado junto con su programa.",
};

function euro(valor: number): string {
  return new Intl.NumberFormat("es-ES", {
    style: "currency",
    currency: "EUR",
  }).format(valor);
}

export default async function AdminHomePage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const ok = typeof params.ok === "string" ? params.ok : "";
  const aviso = ok ? AVISOS[ok] : undefined;

  let cursos: CursoAdmin[] = [];
  let profesores: ProfesorOpcion[] = [];
  let error: string | null = null;

  try {
    [cursos, profesores] = await Promise.all([
      listarCursosAdmin(),
      listarProfesoresOpciones(),
    ]);
  } catch (err) {
    error = mensajeErrorAdmin(err);
  }

  const nombresProfesores = new Map(
    profesores.map((profesor) => [profesor.id, profesor.nombre])
  );
  const disponibles = cursos.filter((curso) => curso.dispo).length;

  return (
    <div>
      {aviso && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {aviso}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Cursos
          </p>
          <p className="mt-1 text-3xl font-bold text-foreground">
            {cursos.length}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Disponibles
          </p>
          <p className="mt-1 text-3xl font-bold text-emerald-700">
            {disponibles}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            No disponibles
          </p>
          <p className="mt-1 text-3xl font-bold text-muted">
            {cursos.length - disponibles}
          </p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-foreground">Catálogo</h2>
        <Link
          href="/admin/cursos/nuevo"
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Añadir curso
        </Link>
      </div>

      {error ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
          <p className="font-semibold">No se pudo cargar el catálogo.</p>
          <p className="mt-2 text-xs">{error}</p>
          <p className="mt-3 text-xs">
            Configura{" "}
            <code className="rounded bg-white px-1 py-0.5 text-[11px]">
              SUPABASE_SERVICE_ROLE_KEY
            </code>{" "}
            en Vercel (Settings → Environment Variables) y vuelve a desplegar.
            Esa clave solo se usa en el servidor y nunca se expone al navegador.
          </p>
        </div>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-xl border border-border bg-white">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border bg-panel text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">Curso</th>
                <th className="px-4 py-3 font-semibold">Precio</th>
                <th className="px-4 py-3 font-semibold">Duración</th>
                <th className="px-4 py-3 font-semibold">Profesor</th>
                <th className="px-4 py-3 font-semibold">Catálogo</th>
                <th className="px-4 py-3 font-semibold text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cursos.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-sm text-muted"
                  >
                    Todavía no hay cursos. Crea el primero con «Añadir curso».
                  </td>
                </tr>
              )}

              {cursos.map((curso) => (
                <tr key={curso.id} className="align-top">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-foreground">
                      {curso.nombre}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      /{curso.slug} · orden {curso.orden}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {euro(curso.precio)}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {curso.duracion_meses} meses
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {curso.profe_id
                      ? nombresProfesores.get(curso.profe_id) ?? "Asignado"
                      : "Sin asignar"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                        curso.dispo
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-panel text-muted"
                      }`}
                    >
                      {curso.dispo ? "Disponible" : "No disponible"}
                    </span>
                    <p className="mt-1 text-[11px] text-muted">{curso.estado}</p>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/cursos/${curso.id}`}
                      className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-panel"
                    >
                      Editar
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <ActualizarChatbotButton configurado={deployHookConfigurado()} />

        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-sm font-semibold text-foreground">
            Cómo se actualiza el chatbot
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            El chatbot se genera desde Supabase en cada despliegue. Al guardar
            un curso se lanza un despliegue automático si{" "}
            <code className="rounded bg-panel px-1 py-0.5 text-[11px]">
              VERCEL_DEPLOY_HOOK_URL
            </code>{" "}
            está configurada; si no, se actualizará en el próximo despliegue
            manual.
          </p>
        </div>
      </div>
    </div>
  );
}
