import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/app/lib/session";
import type { GoogleEnrollment } from "@/app/lib/google-backend";
import type { HistorialItem, Nota } from "@/app/lib/professor";
import { formatearFecha, formatearFechaHora } from "@/app/lib/professor";
import {
  alcanceProfesor,
  listarHistorial,
  listarInscripciones,
  listarNotas,
  mensajeError,
  puedeGestionar,
} from "@/app/lib/professor-data";
import type { AlcanceProfesor } from "@/app/lib/professor-data";
import EstadoBadge from "@/app/components/profesor/EstadoBadge";
import NoteForm from "@/app/components/profesor/NoteForm";
import StatusButton from "@/app/components/profesor/StatusButton";
import DeleteCourseButton from "@/app/components/profesor/DeleteCourseButton";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function InscripcionDetallePage({ params }: PageProps) {
  const user = await getSession();

  if (!user) return null;

  const { id } = await params;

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

  const inscripcion = inscripciones.find((item) => item.id === id);

  if (!error && !inscripcion) {
    notFound();
  }

  if (inscripcion && !puedeGestionar(alcance, inscripcion.slug)) {
    notFound();
  }

  let historial: HistorialItem[] = [];
  let notas: Nota[] = [];
  let errorNotas: string | null = null;

  if (inscripcion) {
    const [historialResultado, notasResultado] = await Promise.allSettled([
      listarHistorial(user.email, inscripcion.id, 50),
      listarNotas(user.email, inscripcion.id),
    ]);

    historial =
      historialResultado.status === "fulfilled" ? historialResultado.value : [];

    if (notasResultado.status === "fulfilled") {
      notas = notasResultado.value;
    } else {
      errorNotas = mensajeError(notasResultado.reason);
    }
  }

  if (error || !inscripcion) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/profesor/inscripciones"
          className="text-xs font-semibold text-brand hover:text-brand-hover"
        >
          ← Volver a inscripciones
        </Link>
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudo cargar la inscripción.
          </strong>{" "}
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <Link
        href="/dashboard/profesor/inscripciones"
        className="text-xs font-semibold text-brand hover:text-brand-hover"
      >
        ← Volver a inscripciones
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-white p-5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              {inscripcion.nombre}
            </h2>
            <EstadoBadge estado={inscripcion.estado} />
          </div>
          <a
            href={`mailto:${inscripcion.email}`}
            className="mt-1 block break-all text-sm text-muted hover:text-brand"
          >
            {inscripcion.email}
          </a>
          <p className="mt-2 text-sm font-semibold text-foreground">
            {inscripcion.curso}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StatusButton
            id={inscripcion.id}
            nombre={inscripcion.nombre}
            curso={inscripcion.curso}
            estado={inscripcion.estado}
          />
          {inscripcion.estado === "Completado" && (
            <DeleteCourseButton
              id={inscripcion.id}
              nombre={inscripcion.nombre}
              curso={inscripcion.curso}
              redirigir
            />
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-white p-5">
          <h3 className="text-sm font-bold text-foreground">
            Datos de la inscripción
          </h3>

          <dl className="mt-4 space-y-3 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                Estado
              </dt>
              <dd className="font-medium text-foreground">
                {inscripcion.estado}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                Inscrito
              </dt>
              <dd className="font-medium text-foreground">
                {formatearFecha(inscripcion.fecha)}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                Última actualización
              </dt>
              <dd className="font-medium text-foreground">
                {formatearFechaHora(inscripcion.actualizado)}
              </dd>
            </div>
            <div className="flex flex-wrap justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                Curso
              </dt>
              <dd className="font-medium text-foreground">
                {inscripcion.curso}
              </dd>
            </div>
            <div className="flex flex-col gap-1 border-t border-border pt-3">
              <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
                ID interno
              </dt>
              <dd className="break-all text-[11px] text-muted">
                {inscripcion.id}
              </dd>
            </div>
          </dl>

          <p className="mt-4 rounded-lg bg-panel/70 px-3 py-2 text-[11px] leading-relaxed text-muted">
            Los cambios de estado envían un correo automático al alumno. Si
            retrocedes un estado, el motivo se guarda en el historial y se
            incluye en el correo.
          </p>
        </section>

        <section className="rounded-xl border border-border bg-white p-5">
          <h3 className="text-sm font-bold text-foreground">
            Historial de cambios
          </h3>

          {historial.length === 0 ? (
            <p className="mt-4 text-sm text-muted">
              Todavía no hay cambios registrados para esta inscripción.
            </p>
          ) : (
            <ol className="mt-4 space-y-4">
              {historial.map((movimiento, index) => (
                <li
                  key={`${movimiento.fecha}-${index}`}
                  className="relative border-l border-border pl-4"
                >
                  <span className="absolute -left-1 top-1.5 h-2 w-2 rounded-full bg-brand" />
                  <p className="text-sm text-foreground">
                    {movimiento.anterior} →{" "}
                    <strong className="font-semibold">
                      {movimiento.nuevo}
                    </strong>
                  </p>
                  <p className="mt-0.5 text-xs text-muted">
                    {formatearFechaHora(movimiento.fecha)}
                  </p>
                  {movimiento.motivo && (
                    <p className="mt-1 rounded bg-amber-50 px-2 py-1 text-[11px] leading-relaxed text-amber-900">
                      Motivo: {movimiento.motivo}
                    </p>
                  )}
                  <p className="mt-0.5 break-all text-[11px] text-muted">
                    Por {movimiento.actor}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="rounded-xl border border-border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground">
            Notas internas
          </h3>
          <span className="text-[11px] text-muted">
            Solo visibles para profesores
          </span>
        </div>

        {errorNotas && (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
            No se pudieron cargar las notas. {errorNotas}
          </p>
        )}

        <NoteForm id={inscripcion.id} />

        {notas.length === 0 ? (
          <p className="mt-4 text-sm text-muted">
            Todavía no hay notas para este alumno.
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {notas.map((nota, index) => (
              <li
                key={`${nota.fecha}-${index}`}
                className="rounded-lg border border-border bg-panel/30 px-3 py-2.5"
              >
                <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">
                  {nota.nota}
                </p>
                <p className="mt-1.5 text-[11px] text-muted">
                  {formatearFechaHora(nota.fecha)} · {nota.actor}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
