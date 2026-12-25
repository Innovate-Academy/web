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

  const visibles = useMemo(
    () =>
      area === "todas"
        ? courses
        : courses.filter((course) => course.is_pack || course.area === area),
    [area, courses]
  );

  return (
    <main>
      <section className="max-w-6xl mx-auto container-mobile pt-10 pb-8 sm:pt-14 sm:pb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          Cursos / Aprende a tu ritmo
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
          Tu próximo paso
          <br />
          empieza aquí.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:mt-5 sm:text-base">
          Cursos en directo y packs para construir tu camino en programación.
          Elige un curso completo o explora nuestros packs.
        </p>
      </section>

      <section className="max-w-6xl mx-auto container-mobile pb-12 sm:pb-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
              Todos los cursos
            </h2>
            <span className="text-xs text-muted">
              {visibles.length} {visibles.length === 1 ? "curso" : "cursos"}
            </span>
          </div>

          {areas.length > 1 && (
            <label className="flex items-center gap-2 text-xs text-muted">
              <span>Área:</span>
              <select
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="rounded-lg border border-border bg-white px-3 py-2 text-xs font-semibold text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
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

        {visibles.length === 0 ? (
          <p className="mt-10 text-sm text-muted">
            No hay cursos disponibles en este momento.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {visibles.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                nextCohort={course.nextCohort}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
