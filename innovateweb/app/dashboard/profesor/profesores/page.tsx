import type { CursoSupabase, Profesor } from "@/app/lib/professor";
import { formatearFecha } from "@/app/lib/professor";
import {
  listarCursos,
  listarProfesores,
  mensajeError,
} from "@/app/lib/professor-data";
import ProfessorAvatar from "@/app/components/profesor/ProfessorAvatar";

export const dynamic = "force-dynamic";

export default async function ProfesoresPage() {
  let profesores: Profesor[] = [];
  let cursos: CursoSupabase[] = [];
  let error: string | null = null;

  try {
    [profesores, cursos] = await Promise.all([
      listarProfesores(),
      listarCursos(),
    ]);
  } catch (err) {
    error = mensajeError(err);
  }

  const nombresRepetidos = profesores.reduce<Record<string, number>>(
    (acc, profesor) => {
      acc[profesor.nombre] = (acc[profesor.nombre] ?? 0) + 1;
      return acc;
    },
    {}
  );

  const sinCorreo = profesores.filter((profesor) => !profesor.email);
  const cursosSinProfesor = cursos.filter((curso) => !curso.profe_id);

  function cursosDe(profesor: Profesor): CursoSupabase[] {
    return cursos.filter((curso) => curso.profe_id === profesor.id);
  }

  function nombreProfesor(id: string | null): string {
    if (!id) return "Sin asignar";
    return profesores.find((profesor) => profesor.id === id)?.nombre ?? "Desconocido";
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          Profesores
        </h2>
        <p className="mt-1 text-sm text-muted">
          Datos leídos de la tabla «profesores» de Supabase y cursos asignados.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudieron cargar los profesores.
          </strong>{" "}
          {error}
        </div>
      )}

      {(sinCorreo.length > 0 || cursosSinProfesor.length > 0) && (
        <div className="rounded-lg border border-border bg-panel/60 p-4 text-xs leading-relaxed text-muted">
          <p className="font-semibold text-foreground">
            Datos que conviene completar en Supabase
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-4">
            {sinCorreo.length > 0 && (
              <li>
                {sinCorreo.length} profesor
                {sinCorreo.length !== 1 ? "es" : ""} sin correo registrado:{" "}
                {sinCorreo.map((profesor) => profesor.nombre).join(", ")}. Ese
                correo es el que permite vincular su cuenta de Google.
              </li>
            )}
            {cursosSinProfesor.length > 0 && (
              <li>
                {cursosSinProfesor.length} curso
                {cursosSinProfesor.length !== 1 ? "s" : ""} sin profesor
                asignado.
              </li>
            )}
          </ul>
        </div>
      )}

      {profesores.length === 0 ? (
        <div className="rounded-xl border border-border bg-white p-10 text-center">
          <p className="text-sm font-semibold text-foreground">
            No hay profesores en la base de datos.
          </p>
          <p className="mt-1 text-xs text-muted">
            Añade registros en la tabla «profesores» de Supabase.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {profesores.map((profesor) => {
            const asignados = cursosDe(profesor);
            const avatar =
              profesor.foto || profesor.avatar_url || profesor.discord_avatar;
            const repetido = (nombresRepetidos[profesor.nombre] ?? 0) > 1;

            return (
              <article
                key={profesor.id}
                className="flex flex-col rounded-xl border border-border bg-white p-5"
              >
                <div className="flex items-start gap-3">
                  <ProfessorAvatar nombre={profesor.nombre} src={avatar} />

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate text-sm font-bold text-foreground">
                        {profesor.nombre}
                      </h3>
                      {repetido && (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Duplicado
                        </span>
                      )}
                    </div>

                    {profesor.email ? (
                      <a
                        href={`mailto:${profesor.email}`}
                        className="block break-all text-xs text-muted hover:text-brand"
                      >
                        {profesor.email}
                      </a>
                    ) : (
                      <p className="text-xs text-amber-700">
                        Sin correo registrado
                      </p>
                    )}

                    <p className="mt-0.5 text-[11px] text-muted">
                      Alta: {formatearFecha(profesor.created_at)}
                    </p>
                  </div>
                </div>

                {(profesor.bio || profesor.descripcion) && (
                  <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted">
                    {profesor.bio || profesor.descripcion}
                  </p>
                )}

                <div className="mt-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                    Cursos asignados
                  </p>
                  {asignados.length === 0 ? (
                    <p className="mt-1 text-xs text-muted">
                      Sin cursos asignados.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {asignados.map((curso) => (
                        <span
                          key={curso.id}
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            curso.estado === "activo"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              curso.estado === "activo"
                                ? "bg-emerald-500"
                                : "bg-gray-400"
                            }`}
                          />
                          {curso.nombre}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!error && cursos.length > 0 && (
        <section className="rounded-xl border border-border bg-white p-5">
          <h3 className="text-sm font-bold text-foreground">
            Cursos y profesor asignado
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="text-xs text-muted">
                <tr className="border-b border-border">
                  <th className="py-2 pr-3 font-semibold">Curso</th>
                  <th className="py-2 pr-3 font-semibold">Profesor</th>
                  <th className="py-2 font-semibold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {cursos.map((curso) => (
                  <tr key={curso.id}>
                    <td className="py-2 pr-3 font-medium text-foreground">
                      {curso.nombre}
                    </td>
                    <td className="py-2 pr-3 text-xs text-muted">
                      {nombreProfesor(curso.profe_id)}
                    </td>
                    <td className="py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          curso.estado === "activo"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {curso.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
