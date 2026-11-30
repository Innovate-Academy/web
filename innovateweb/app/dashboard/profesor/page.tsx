import Link from "next/link";
import { getSession } from "@/app/lib/session";
import type { GoogleEnrollment } from "@/app/lib/google-backend";
import type {
  CursoSupabase,
  HistorialItem,
  Profesor,
} from "@/app/lib/professor";
import {
  formatearFecha,
  formatearFechaHora,
  resumirInscripciones,
} from "@/app/lib/professor";
import {
  listarCursos,
  listarHistorial,
  listarInscripciones,
  listarProfesores,
  mensajeError,
} from "@/app/lib/professor-data";
import EstadoBadge from "@/app/components/profesor/EstadoBadge";

export const dynamic = "force-dynamic";

export default async function ProfesorResumenPage() {
  const user = await getSession();

  if (!user) return null;

  let inscripciones: GoogleEnrollment[] = [];
  let historial: HistorialItem[] = [];
  let profesores: Profesor[] = [];
  let cursos: CursoSupabase[] = [];
  let errorBackend: string | null = null;
  let errorSupabase: string | null = null;

  try {
    inscripciones = await listarInscripciones(user.email);
  } catch (err) {
    errorBackend = mensajeError(err);
  }

  try {
    historial = await listarHistorial(user.email, undefined, 6);
  } catch {
    historial = [];
  }

  try {
    [profesores, cursos] = await Promise.all([
      listarProfesores(),
      listarCursos(),
    ]);
  } catch (err) {
    errorSupabase = mensajeError(err);
  }

  const resumen = resumirInscripciones(inscripciones);
  const ultimas = inscripciones.slice(0, 5);

  const miProfesor =
    profesores.find(
      (profesor) =>
        profesor.email &&
        profesor.email.trim().toLowerCase() === user.email.toLowerCase()
    ) ?? null;

  const registrosMismoNombre = miProfesor
    ? profesores.filter((profesor) => profesor.nombre === miProfesor.nombre)
    : [];

  const misCursos = cursos.filter((curso) =>
    registrosMismoNombre.some((profesor) => profesor.id === curso.profe_id)
  );

  return (
    <div className="space-y-6">
      {errorBackend && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudieron cargar las inscripciones.
          </strong>{" "}
          {errorBackend}
        </div>
      )}

      {errorSupabase && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudieron cargar los profesores.
          </strong>{" "}
          {errorSupabase}
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/dashboard/profesor/inscripciones?estado=En%20espera"
          className="rounded-xl border border-amber-200 bg-amber-50 p-4 transition-colors hover:border-amber-300"
        >
          <p className="text-2xl font-bold text-amber-900">{resumen.espera}</p>
          <p className="mt-1 text-xs font-semibold text-amber-800">
            En espera
          </p>
          <p className="mt-2 text-[11px] text-amber-700">Revisar →</p>
        </Link>

        <Link
          href="/dashboard/profesor/inscripciones?estado=Cursando"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 transition-colors hover:border-emerald-300"
        >
          <p className="text-2xl font-bold text-emerald-900">
            {resumen.cursando}
          </p>
          <p className="mt-1 text-xs font-semibold text-emerald-800">Cursando</p>
          <p className="mt-2 text-[11px] text-emerald-700">Ver cursos →</p>
        </Link>

        <Link
          href="/dashboard/profesor/inscripciones?estado=Completado"
          className="rounded-xl border border-brand/20 bg-brand/5 p-4 transition-colors hover:border-brand/40"
        >
          <p className="text-2xl font-bold text-brand">{resumen.completado}</p>
          <p className="mt-1 text-xs font-semibold text-brand">Completados</p>
          <p className="mt-2 text-[11px] text-brand/80">Ver historial →</p>
        </Link>

        <div className="rounded-xl border border-border bg-white p-4">
          <p className="text-2xl font-bold text-foreground">{resumen.total}</p>
          <p className="mt-1 text-xs font-semibold text-muted">Total</p>
          <p className="mt-2 text-[11px] text-muted">Inscripciones</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-white p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">
              Últimas inscripciones
            </h2>
            <Link
              href="/dashboard/profesor/inscripciones"
              className="text-xs font-semibold text-brand hover:text-brand-hover"
            >
              Ver todas
            </Link>
          </div>

          {ultimas.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              Todavía no hay inscripciones en la hoja.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {ultimas.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/dashboard/profesor/inscripciones/${item.id}`}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2.5 transition-colors hover:border-brand/30 hover:bg-panel/40"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {item.nombre}
                      </p>
                      <p className="truncate text-xs text-muted">{item.curso}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <EstadoBadge estado={item.estado} />
                      <span className="hidden text-[11px] text-muted sm:inline">
                        {formatearFecha(item.fecha)}
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-white p-5">
          <h2 className="text-sm font-bold text-foreground">
            Últimos movimientos
          </h2>

          {historial.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              Todavía no hay cambios de estado registrados desde el panel.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {historial.map((movimiento, index) => (
                <li key={`${movimiento.id}-${index}`} className="flex gap-3">
                  <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand" />
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">
                      <strong className="font-semibold">
                        {movimiento.alumno}
                      </strong>{" "}
                      · {movimiento.curso}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {movimiento.anterior} → {movimiento.nuevo} ·{" "}
                      {formatearFechaHora(movimiento.fecha)}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-muted">
                      {movimiento.actor}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-foreground">Mi perfil</h2>
          <Link
            href="/dashboard/profesor/profesores"
            className="text-xs font-semibold text-brand hover:text-brand-hover"
          >
            Ver todos los profesores
          </Link>
        </div>

        {miProfesor ? (
          <div className="mt-4">
            <p className="text-sm font-semibold text-foreground">
              {miProfesor.nombre}
            </p>
            <p className="text-xs text-muted">{miProfesor.email}</p>

            {misCursos.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {misCursos.map((curso) => (
                  <span
                    key={curso.id}
                    className="rounded-full bg-panel px-3 py-1 text-[11px] font-semibold text-foreground"
                  >
                    {curso.nombre}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted">
                No tienes cursos asignados en la base de datos.
              </p>
            )}

            {registrosMismoNombre.length > 1 && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
                Hay {registrosMismoNombre.length} registros con el nombre «
                {miProfesor.nombre}» en Supabase. Conviene unificarlos para que
                los cursos y el correo queden en la misma fila.
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm leading-relaxed text-muted">
            Tu cuenta de Google no está vinculada a un registro de la tabla
            «profesores». Puedes usar el panel con normalidad; para mostrar tu
            perfil, añade tu correo en Supabase.
          </p>
        )}
      </section>
    </div>
  );
}
