import Link from "next/link";
import {
  canCohortEnroll,
  formatCents,
  formatLocalizedDate,
  getCohortFreeSeats,
  type CohortRecord,
  type CourseRecord,
} from "../lib/domain";
import { CourseStatus, PriceSummary } from "./ui";

export default function CourseDetailView({
  course,
  cohorts,
  includedCourses,
}: {
  course: CourseRecord;
  cohorts: CohortRecord[];
  includedCourses: CourseRecord[];
}) {
  const nextCohort =
    cohorts.find((c) => canCohortEnroll(c).canEnroll) ?? cohorts[0] ?? null;
  const enrollState = nextCohort ? canCohortEnroll(nextCohort).reason : "closed";

  const ctaLabel =
    enrollState === "ok"
      ? "Matricularme"
      : enrollState === "full"
        ? "Unirme a la lista de espera"
        : "Avísame de la próxima";

  const groupedModules = Array.from(
    new Map(course.syllabus.map((m) => [m.mes, m])).values()
  );

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <Link
        href="/cursos"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-foreground"
      >
        ← Volver al catálogo
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.45fr_0.9fr]">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-brand/10 px-3 py-1 text-xs font-semibold text-brand">
              {course.area} · {course.level}
            </span>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-foreground">
              {course.duration_label}
            </span>
            <CourseStatus cohort={nextCohort} />
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight md:text-4xl">
            {course.title}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted md:text-base">
            {course.long_description}
          </p>

          {includedCourses.length > 0 && (
            <section className="mt-8 rounded-xl border border-border bg-panel/60 p-6">
              <h2 className="text-base font-bold text-foreground">
                Cursos incluidos en este pack (15 % de ahorro)
              </h2>
              <ul className="mt-3 space-y-2 text-sm">
                {includedCourses.map((inc) => (
                  <li key={inc.slug} className="flex items-center justify-between gap-4">
                    <Link
                      href={`/curso?c=${encodeURIComponent(inc.slug)}`}
                      className="font-semibold text-brand hover:text-brand-hover"
                    >
                      {inc.title} ({inc.duration_label})
                    </Link>
                    <span className="text-muted">
                      {formatCents(inc.price_cents, inc.currency)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">
                Al matricularte en este pack se generará una matrícula independiente por cada curso incluido con su cohorte correspondiente.
              </p>
            </section>
          )}

          <section className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="text-sm font-bold text-foreground">Objetivos y a quién va dirigido</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {course.objectives || course.short_description}
              </p>
              <p className="mt-2 text-xs text-muted">
                <strong className="text-foreground">Nivel:</strong> {course.level}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-white p-5">
              <h2 className="text-sm font-bold text-foreground">Requisitos y herramientas</h2>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {course.requirements}
              </p>
              <p className="mt-2 text-xs text-muted">
                <strong className="text-foreground">Programas:</strong>{" "}
                {course.tools.join(", ")}
              </p>
            </div>
          </section>

          <section className="mt-8 rounded-xl border border-border bg-white p-6">
            <h2 className="text-lg font-bold text-foreground">Modalidad, calendario y entregables</h2>
            <dl className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-semibold text-foreground">Modalidad</dt>
                <dd className="mt-1 text-muted">{course.modality}</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">Profesor responsable</dt>
                <dd className="mt-1 text-muted">
                  {nextCohort?.teacher_name ?? "Equipo docente Innovate Academy"}
                </dd>
              </div>
              {nextCohort && (
                <>
                  <div>
                    <dt className="font-semibold text-foreground">Próxima cohorte</dt>
                    <dd className="mt-1 text-muted">
                      {nextCohort.internal_name} · Inicio{" "}
                      {formatLocalizedDate(nextCohort.start_date, nextCohort.timezone)}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-foreground">Horario y sesiones</dt>
                    <dd className="mt-1 text-muted">
                      {nextCohort.schedule_text} ({nextCohort.timezone}) · {nextCohort.total_sessions} sesiones
                    </dd>
                  </div>
                </>
              )}
            </dl>
            <div className="mt-5 border-t border-border pt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                Entregables y certificado
              </h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted">
                {course.deliverables.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </section>

          <section className="mt-8 rounded-xl border border-border bg-white overflow-hidden">
            <div className="border-b border-border px-6 py-4">
              <h2 className="text-lg font-bold text-foreground">Temario por módulos</h2>
            </div>
            <div className="divide-y divide-border">
              {groupedModules.map((mesItem) => {
                const modulosMes = course.syllabus.filter((m) => m.mes === mesItem.mes);
                return (
                  <div key={mesItem.mes} className="px-6 py-5">
                    <h3 className="text-sm font-bold text-brand">Bloque / Mes {mesItem.mes}</h3>
                    <div className="mt-3 space-y-3">
                      {modulosMes.map((mod) => (
                        <div key={mod.titulo} className="rounded-lg border border-border bg-background/70 p-4">
                          <h4 className="text-sm font-semibold text-foreground">{mod.titulo}</h4>
                          <p className="mt-1 text-xs leading-relaxed text-muted">{mod.contenido}</p>
                          {mod.descripcion ? (
                            <p className="mt-1 text-xs italic text-muted">{mod.descripcion}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="mt-8 rounded-xl border border-border bg-panel/60 p-6 text-xs leading-relaxed text-muted">
            <h2 className="text-sm font-bold text-foreground">
              Política de desistimiento (14 días naturales)
            </h2>
            <p className="mt-2">
              Dispones de 14 días naturales desde la contratación para desistir sin indicar motivo. Si la cohorte no ha comenzado, el reembolso es del 100 %. Si solicitas comenzar antes de finalizar los 14 días y luego desistes, se devuelve la parte proporcional a las sesiones no impartidas.{" "}
              <Link href="/desistimiento" className="font-semibold text-brand hover:text-brand-hover">
                Consultar política completa →
              </Link>
            </p>
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start space-y-4">
          {nextCohort ? (
            <PriceSummary
              courseTitle={course.title}
              cohortName={nextCohort.internal_name}
              startDate={nextCohort.start_date}
              timezone={nextCohort.timezone}
              scheduleText={nextCohort.schedule_text}
              amountCents={nextCohort.final_price_cents || course.price_cents}
              currency={course.currency}
              taxRateBps={course.tax_rate_bps}
            />
          ) : (
            <div className="rounded-xl border border-border bg-white p-5">
              <p className="text-xl font-bold text-foreground">
                {formatCents(course.price_cents, course.currency)}
              </p>
              <p className="mt-1 text-xs text-muted">Pago único · IVA incluido</p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-white p-5 space-y-3">
            {nextCohort && (
              <p className="text-xs text-muted">
                Plazas disponibles:{" "}
                <strong className="text-foreground">
                  {getCohortFreeSeats(nextCohort)} de {nextCohort.max_capacity}
                </strong>
              </p>
            )}
            <Link
              href={
                nextCohort
                  ? `/matricula/${course.slug}?cohort=${encodeURIComponent(nextCohort.id)}`
                  : `/matricula/${course.slug}`
              }
              className="block w-full rounded-lg bg-brand py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
            >
              {ctaLabel}
            </Link>
            <Link
              href="/soporte"
              className="block w-full rounded-lg border border-border bg-white py-2.5 text-center text-xs font-semibold text-foreground hover:bg-gray-50"
            >
              Resolver dudas con Soporte
            </Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
