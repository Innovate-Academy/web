"use client";

import { useMemo, useState } from "react";
import { CourseCard } from "../components/ui";
import type { CohortRecord, CourseRecord } from "../lib/domain";

export type CatalogCourse = CourseRecord & {
  cohorts: CohortRecord[];
  nextCohort: CohortRecord | null;
};

export default function CursosClient({
  courses,
}: {
  courses: CatalogCourse[];
}) {
  const [area, setArea] = useState("todas");

  const areas = useMemo(() => {
    const set = new Set(
      courses.filter((course) => !course.is_pack).map((course) => course.area)
    );
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [courses]);

  const cursosVisibles = useMemo(
    () =>
      area === "todas"
        ? courses.filter((course) => !course.is_pack)
        : courses.filter((course) => !course.is_pack && course.area === area),
    [area, courses]
  );
  const packs = courses.filter((course) => course.is_pack);

  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-7 sm:px-6 sm:pb-10 sm:pt-12">
        <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 px-3 py-1 text-[11px] font-semibold text-brand sm:text-xs">
          <span
            className="h-1.5 w-1.5 rounded-full bg-emerald-500"
            aria-hidden="true"
          />
          Cursos · Aprende a tu ritmo
        </p>
        <h1 className="mt-4 text-[1.9rem] font-bold leading-[1.12] tracking-[-0.03em] sm:mt-5 sm:text-4xl md:text-5xl">
          Tu próximo paso
          <br />
          empieza aquí.
        </h1>
        <p className="mt-4 max-w-xl text-[15px] leading-7 text-muted sm:mt-5 sm:text-base sm:leading-relaxed">
          Cursos en directo y packs para construir tu camino en programación.
          Elige un curso completo o explora nuestros packs.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-[1.45rem] font-bold tracking-tight sm:text-2xl">
              Cursos Individuales
            </h2>
            <span className="mt-1 block text-xs text-muted">
              {cursosVisibles.length}{" "}
              {cursosVisibles.length === 1 ? "curso" : "cursos"}
            </span>
          </div>

          {areas.length > 1 && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <span className="shrink-0 font-medium">Área:</span>
              <select
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-white px-3.5 py-2 text-sm font-semibold text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 sm:flex-none sm:text-xs"
              >
                <option value="todas">Todas las áreas</option>
                {areas.map((nombre) => (
                  <option key={nombre} value={nombre}>
                    {nombre}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {cursosVisibles.length === 0 ? (
          <p className="mt-10 text-sm text-muted">
            No hay cursos disponibles en este momento.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cursosVisibles.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                nextCohort={course.nextCohort}
              />
            ))}
          </div>
        )}

        {packs.length > 0 && (
          <section className="mt-12 border-t border-border pt-8 sm:mt-16 sm:pt-10">
            <h2 className="text-[1.45rem] font-bold tracking-tight sm:text-2xl">
              Packs de Ahorro
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {packs.map((pack) => (
                <CourseCard
                  key={pack.id}
                  course={pack}
                  nextCohort={pack.nextCohort}
                  includedCourses={courses.filter((course) =>
                    pack.pack_course_slugs.includes(course.slug)
                  )}
                />
              ))}
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
