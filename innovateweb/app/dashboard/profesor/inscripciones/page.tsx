import Link from "next/link";
import { getSession } from "@/app/lib/session";
import type { GoogleEnrollment } from "@/app/lib/google-backend";
import { ESTADOS_INFO, formatearFecha } from "@/app/lib/professor";
import {
  alcanceProfesor,
  filtrarPorAlcance,
  listarInscripciones,
  mensajeError,
} from "@/app/lib/professor-data";
import type { AlcanceProfesor } from "@/app/lib/professor-data";
import EstadoBadge from "@/app/components/profesor/EstadoBadge";
import StatusButton from "@/app/components/profesor/StatusButton";
import DeleteCourseButton from "@/app/components/profesor/DeleteCourseButton";

const ESTADOS = ["En espera", "Cursando", "Completado"];

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function texto(valor: string | string[] | undefined): string {
  return typeof valor === "string" ? valor.trim() : "";
}

export default async function InscripcionesPage({ searchParams }: PageProps) {
  const user = await getSession();

  if (!user) return null;

  const params = await searchParams;
  const estadoFiltro = texto(params.estado);
  const cursoFiltro = texto(params.curso);
  const busqueda = texto(params.q);

  let inscripciones: GoogleEnrollment[] = [];
  let alcance: AlcanceProfesor = {
    slugs: [],
    nombres: [],
    restringido: false,
  };
  let error: string | null = null;

  try {
    [inscripciones, alcance] = await Promise.all([
      listarInscripciones(user.email),
      alcanceProfesor(user.email),
    ]);
  } catch (err) {
    error = mensajeError(err);
  }

  const visibles = filtrarPorAlcance(inscripciones, alcance);

  const cursosDisponibles = Array.from(
    new Map(visibles.map((item) => [item.slug, item.curso] as const)).entries()
  ).sort((a, b) => a[1].localeCompare(b[1], "es"));

  let filtradas = visibles;

  if (estadoFiltro) {
    filtradas = filtradas.filter((item) => item.estado === estadoFiltro);
  }

  if (cursoFiltro) {
    filtradas = filtradas.filter((item) => item.slug === cursoFiltro);
  }

  if (busqueda) {
    const termino = busqueda.toLowerCase();
    filtradas = filtradas.filter((item) =>
      `${item.nombre} ${item.email} ${item.curso}`
        .toLowerCase()
        .includes(termino)
    );
  }

  function urlCon(cambios: Record<string, string | undefined>): string {
    const query = new URLSearchParams();

    if (busqueda) query.set("q", busqueda);
    if (cursoFiltro) query.set("curso", cursoFiltro);
    if (estadoFiltro) query.set("estado", estadoFiltro);

    Object.entries(cambios).forEach(([clave, valor]) => {
      if (valor) query.set(clave, valor);
      else query.delete(clave);
    });

    const cadena = query.toString();

    return `/dashboard/profesor/inscripciones${cadena ? `?${cadena}` : ""}`;
  }

  const exportar = new URLSearchParams();

  if (busqueda) exportar.set("q", busqueda);
  if (cursoFiltro) exportar.set("curso", cursoFiltro);
  if (estadoFiltro) exportar.set("estado", estadoFiltro);

  const exportHref = `/api/profesor/export${
    exportar.toString() ? `?${exportar.toString()}` : ""
  }`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
            Inscripciones
          </h2>
          <p className="mt-1 text-sm text-muted">
            {error
              ? "No se pudieron cargar los datos."
              : `${filtradas.length} de ${visibles.length} inscripciones`}
          </p>
        </div>
        <div className="flex items-center gap-4">
          {!error && (
            <a
              href={exportHref}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Exportar CSV
            </a>
          )}
          <Link
            href="/dashboard/profesor/inscripciones"
            className="text-xs font-semibold text-brand hover:text-brand-hover"
          >
            Quitar filtros
          </Link>
        </div>
      </div>

      {!error && (
        <div
          className={`rounded-lg border p-3 text-[11px] leading-relaxed ${
            alcance.restringido
              ? "border-border bg-panel/60 text-muted"
              : "border-amber-200 bg-amber-50 text-amber-900"
          }`}
        >
          {alcance.restringido ? (
            <>
              <span className="font-semibold text-foreground">
                Solo tus cursos:
              </span>{" "}
              {alcance.nombres.join(", ")}
            </>
          ) : (
            <>
              <span className="font-semibold">Sin cursos asignados:</span> ves
              las inscripciones de todos los cursos. Pide que asignen tus cursos
              en Supabase para limitar esta lista.
            </>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudieron cargar las inscripciones.
          </strong>{" "}
          {error}
        </div>
      )}

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {["", ...ESTADOS].map((estado) => {
          const activo = estadoFiltro === estado;

          return (
            <Link
              key={estado || "todas"}
              href={urlCon({ estado: estado || undefined })}
              className={`whitespace-nowrap rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                activo
                  ? "border-brand bg-brand text-white"
                  : "border-border bg-white text-muted hover:border-brand/30 hover:text-foreground"
              }`}
            >
              {estado || "Todas"}
            </Link>
          );
        })}
      </div>

      <form
        method="get"
        action="/dashboard/profesor/inscripciones"
        className="grid gap-2 rounded-xl border border-border bg-white p-3 sm:grid-cols-[1fr_auto_auto]"
      >
        {estadoFiltro && (
          <input type="hidden" name="estado" value={estadoFiltro} />
        )}

        <input
          type="search"
          name="q"
          defaultValue={busqueda}
          placeholder="Buscar por nombre, correo o curso"
          className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm"
        />

        <select
          name="curso"
          defaultValue={cursoFiltro}
          className="w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:w-56 sm:text-sm"
        >
          <option value="">Todos los cursos</option>
          {cursosDisponibles.map(([slug, nombre]) => (
            <option key={slug} value={slug}>
              {nombre}
            </option>
          ))}
        </select>

        <button
          type="submit"
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Filtrar
        </button>
      </form>

      {!error && filtradas.length === 0 ? (
        <div className="rounded-xl border border-border bg-white p-10 text-center">
          <p className="text-sm font-semibold text-foreground">
            No hay inscripciones con estos filtros.
          </p>
          <p className="mt-1 text-xs text-muted">
            Prueba con otro estado, otro curso o borra la búsqueda.
          </p>
        </div>
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-xl border border-border bg-white md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-panel text-xs text-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Alumno</th>
                  <th className="px-4 py-3 font-semibold">Curso</th>
                  <th className="px-4 py-3 font-semibold">Estado</th>
                  <th className="px-4 py-3 font-semibold">Inscrito</th>
                  <th className="px-4 py-3 text-right font-semibold">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtradas.map((item) => (
                  <tr key={item.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">
                        {item.nombre}
                      </p>
                      <a
                        href={`mailto:${item.email}`}
                        className="text-xs text-muted hover:text-brand"
                      >
                        {item.email}
                      </a>
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {item.curso}
                    </td>
                    <td className="px-4 py-3">
                      <EstadoBadge estado={item.estado} />
                    </td>
                    <td className="px-4 py-3 text-xs text-muted">
                      {formatearFecha(item.fecha)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <StatusButton
                          id={item.id}
                          nombre={item.nombre}
                          curso={item.curso}
                          estado={item.estado}
                        />
                        {item.estado === "Completado" && (
                          <DeleteCourseButton
                            id={item.id}
                            nombre={item.nombre}
                            curso={item.curso}
                          />
                        )}
                        <Link
                          href={`/dashboard/profesor/inscripciones/${item.id}`}
                          className="whitespace-nowrap rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-panel hover:text-foreground"
                        >
                          Detalle
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-3 md:hidden">
            {filtradas.map((item) => (
              <article
                key={item.id}
                className="rounded-xl border border-border bg-white p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">
                      {item.nombre}
                    </p>
                    <a
                      href={`mailto:${item.email}`}
                      className="block truncate text-xs text-muted"
                    >
                      {item.email}
                    </a>
                  </div>
                  <EstadoBadge estado={item.estado} />
                </div>

                <p className="mt-2 text-xs text-muted">{item.curso}</p>
                <p className="mt-1 text-[11px] text-muted">
                  Inscrito el {formatearFecha(item.fecha)}
                </p>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <StatusButton
                    id={item.id}
                    nombre={item.nombre}
                    curso={item.curso}
                    estado={item.estado}
                  />
                  {item.estado === "Completado" && (
                    <DeleteCourseButton
                      id={item.id}
                      nombre={item.nombre}
                      curso={item.curso}
                    />
                  )}
                  <Link
                    href={`/dashboard/profesor/inscripciones/${item.id}`}
                    className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-panel hover:text-foreground"
                  >
                    Detalle
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <p className="text-[11px] text-muted">
        Estados disponibles:{" "}
        {ESTADOS.map((estado) => ESTADOS_INFO[estado]?.etiqueta ?? estado).join(
          " · "
        )}
        . Los cambios avisan al alumno por correo.
      </p>
    </div>
  );
}
