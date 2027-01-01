"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import {
  calculatePackPriceCents,
  formatCents,
} from "@/app/lib/domain";
import type { AdminCourseSummary, AdminDashboardData } from "@/app/lib/admin-dashboard";

interface CourseFormState {
  title: string;
  description: string;
  priceEuros: string;
  enrollmentState: "abierto" | "proximamente" | "cerrado";
  startDate: string;
  tools: string;
  isPack: boolean;
  packDiscountPct: string;
  packCourseSlugs: string[];
}

const INPUT_CLASS =
  "mt-1.5 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20";

function blankForm(): CourseFormState {
  return {
    title: "",
    description: "",
    priceEuros: "",
    enrollmentState: "proximamente",
    startDate: "",
    tools: "",
    isPack: false,
    packDiscountPct: "15",
    packCourseSlugs: [],
  };
}

function formForCourse(course: AdminCourseSummary): CourseFormState {
  return {
    title: course.title,
    description: course.description,
    priceEuros: (course.priceCents / 100).toFixed(2),
    enrollmentState: course.enrollmentState,
    startDate: course.startDate,
    tools: course.tools.join(", "),
    isPack: course.isPack,
    packDiscountPct: String(course.packDiscountPct || 15),
    packCourseSlugs: course.packCourseSlugs,
  };
}

function formatRevenue(revenueByCurrency: Record<string, number>): string {
  const entries = Object.entries(revenueByCurrency);
  if (entries.length === 0) return formatCents(0);
  return entries
    .sort(([currencyA], [currencyB]) => currencyA.localeCompare(currencyB))
    .map(([currency, cents]) => {
      try {
        return formatCents(cents, currency);
      } catch {
        return `${(cents / 100).toFixed(2)} ${currency}`;
      }
    })
    .join(" · ");
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Fecha no disponible"
    : new Intl.DateTimeFormat("es-ES", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function enrollmentLabel(status: string): string {
  const labels: Record<string, string> = {
    ACTIVA: "Activa",
    PENDIENTE_PAGO: "Pendiente de pago",
    CADUCADA: "Caducada",
    BAJA: "Baja",
    CANCELADA: "Cancelada",
  };
  return labels[status] ?? status;
}

function paymentLabel(status: string | null): string {
  if (!status) return "Sin pago";
  const labels: Record<string, string> = {
    CREADO: "Creado",
    PENDIENTE: "Pendiente",
    PAGADO: "Pagado",
    FALLIDO: "Fallido",
    CANCELADO: "Cancelado",
    PARCIALMENTE_REEMBOLSADO: "Reembolso parcial",
    REEMBOLSADO: "Reembolsado",
    DISPUTADO: "Disputado",
    REVISION_MANUAL: "Revisión manual",
  };
  return labels[status] ?? status;
}

function courseStateLabel(state: AdminCourseSummary["enrollmentState"]): string {
  if (state === "abierto") return "Abierto";
  if (state === "proximamente") return "Próximamente";
  return "Cerrado";
}

export default function AdminOverview({
  data,
}: {
  data: AdminDashboardData;
}) {
  const router = useRouter();
  const [courseFilter, setCourseFilter] = useState("todos");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingCourseId, setEditingCourseId] = useState<number | null>(null);
  const [form, setForm] = useState<CourseFormState>(blankForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const baseCourses = data.catalog.filter(
    (course) => !course.isPack && course.publicationStatus !== "archivado"
  );
  const filteredEnrollments =
    courseFilter === "todos"
      ? data.enrollments
      : data.enrollments.filter(
          (enrollment) => String(enrollment.courseId) === courseFilter
        );

  function editCourse(course: AdminCourseSummary) {
    setShowCreateForm(false);
    setEditingCourseId(course.id);
    setForm(formForCourse(course));
    setError(null);
    setNotice(null);
  }

  function startCreate() {
    setEditingCourseId(null);
    setForm(blankForm());
    setShowCreateForm(true);
    setError(null);
    setNotice(null);
  }

  function closeEditor() {
    setEditingCourseId(null);
    setShowCreateForm(false);
    setForm(blankForm());
    setError(null);
  }

  async function saveCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);

    const body = {
      title: form.title,
      description: form.description,
      priceEuros: form.priceEuros,
      enrollmentState: form.enrollmentState,
      startDate: form.startDate,
      tools: form.tools,
      isPack: form.isPack,
      packDiscountPct: Number(form.packDiscountPct),
      packCourseSlugs: form.packCourseSlugs,
    };

    try {
      const response = await fetch(
        editingCourseId === null
          ? "/api/admin/catalogo"
          : `/api/admin/catalogo/${editingCourseId}`,
        {
          method: editingCourseId === null ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "No se pudo guardar el curso.");
        return;
      }

      closeEditor();
      setNotice(
        editingCourseId === null
          ? "Curso o pack creado correctamente."
          : "Cambios guardados correctamente."
      );
      router.refresh();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "No se pudo guardar el curso."
      );
    } finally {
      setBusy(false);
    }
  }

  async function archiveCourse(course: AdminCourseSummary) {
    if (
      !window.confirm(
        `¿Archivar «${course.title}»? Se conservarán sus matrículas e historial.`
      )
    ) {
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const response = await fetch(`/api/admin/catalogo/${course.id}`, {
        method: "DELETE",
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error ?? "No se pudo archivar el curso.");
        return;
      }
      setNotice(`«${course.title}» se archivó.`);
      router.refresh();
    } catch (archiveError) {
      setError(
        archiveError instanceof Error
          ? archiveError.message
          : "No se pudo archivar el curso."
      );
    } finally {
      setBusy(false);
    }
  }

  const selectedBasePrices = form.packCourseSlugs
    .map((slug) => baseCourses.find((course) => course.slug === slug)?.priceCents)
    .filter((price): price is number => price !== undefined);
  const calculatedPackPrice =
    selectedBasePrices.length > 0
      ? calculatePackPriceCents(
          selectedBasePrices,
          Number(form.packDiscountPct) || 15
        )
      : 0;

  function renderEditor(isNew: boolean) {
    return (
      <form
        onSubmit={saveCourse}
        className="mt-4 rounded-xl border border-brand/30 bg-panel p-4 sm:p-5"
      >
        <h3 className="text-base font-semibold text-foreground">
          {isNew
            ? "Crear curso o pack"
            : `Editar ${form.isPack ? "pack" : "curso"}`}
        </h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-muted">
            Título
            <input
              className={INPUT_CLASS}
              required
              maxLength={120}
              value={form.title}
              onChange={(event) =>
                setForm({ ...form, title: event.target.value })
              }
            />
          </label>
          <label className="text-xs font-semibold text-muted">
            Precio (€)
            <input
              className={INPUT_CLASS}
              type="number"
              min="0"
              step="0.01"
              required
              readOnly={form.isPack}
              value={
                form.isPack
                  ? (calculatedPackPrice / 100).toFixed(2)
                  : form.priceEuros
              }
              onChange={(event) =>
                setForm({ ...form, priceEuros: event.target.value })
              }
            />
            {form.isPack ? (
              <span className="mt-1 block font-normal">
                Calculado según los cursos incluidos y el porcentaje de ahorro.
              </span>
            ) : null}
          </label>
          <label className="text-xs font-semibold text-muted sm:col-span-2">
            Descripción
            <textarea
              className={INPUT_CLASS}
              required
              maxLength={1000}
              rows={3}
              value={form.description}
              onChange={(event) =>
                setForm({ ...form, description: event.target.value })
              }
            />
          </label>
          <label className="text-xs font-semibold text-muted">
            Estado de inscripción
            <select
              className={INPUT_CLASS}
              value={form.enrollmentState}
              onChange={(event) => {
                const state = event.target.value;
                if (
                  state === "abierto" ||
                  state === "proximamente" ||
                  state === "cerrado"
                ) {
                  setForm({ ...form, enrollmentState: state });
                }
              }}
            >
              <option value="abierto">Abierto</option>
              <option value="proximamente">Próximamente</option>
              <option value="cerrado">Cerrado</option>
            </select>
          </label>
          <label className="text-xs font-semibold text-muted">
            Fecha de inicio
            <input
              className={INPUT_CLASS}
              type="date"
              required
              value={form.startDate}
              onChange={(event) =>
                setForm({ ...form, startDate: event.target.value })
              }
            />
          </label>
          <label className="text-xs font-semibold text-muted sm:col-span-2">
            Herramientas (separadas por comas o líneas)
            <textarea
              className={INPUT_CLASS}
              rows={2}
              value={form.tools}
              onChange={(event) =>
                setForm({ ...form, tools: event.target.value })
              }
            />
          </label>
          {isNew ? (
            <label className="flex items-center gap-2 text-sm font-medium text-foreground sm:col-span-2">
              <input
                type="checkbox"
                checked={form.isPack}
                onChange={(event) =>
                  setForm({
                    ...form,
                    isPack: event.target.checked,
                    packCourseSlugs: [],
                  })
                }
              />
              Crear como pack de ahorro
            </label>
          ) : null}
          {form.isPack ? (
            <>
              <label className="text-xs font-semibold text-muted">
                Ahorro (%)
                <input
                  className={INPUT_CLASS}
                  type="number"
                  min="1"
                  max="90"
                  step="1"
                  required
                  value={form.packDiscountPct}
                  onChange={(event) =>
                    setForm({ ...form, packDiscountPct: event.target.value })
                  }
                />
              </label>
              <fieldset className="rounded-lg border border-border p-3 sm:col-span-2">
                <legend className="px-1 text-xs font-semibold text-muted">
                  Cursos incluidos (selecciona al menos dos)
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {baseCourses.map((course) => (
                    <label
                      key={course.id}
                      className="flex items-center gap-2 text-sm text-foreground"
                    >
                      <input
                        type="checkbox"
                        checked={form.packCourseSlugs.includes(course.slug)}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            packCourseSlugs: event.target.checked
                              ? [...form.packCourseSlugs, course.slug]
                              : form.packCourseSlugs.filter(
                                  (slug) => slug !== course.slug
                                ),
                          })
                        }
                      />
                      {course.title}
                    </label>
                  ))}
                  {baseCourses.length === 0 ? (
                    <p className="text-xs text-muted">
                      Crea cursos individuales antes de crear un pack.
                    </p>
                  ) : null}
                </div>
              </fieldset>
            </>
          ) : null}
        </div>
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {busy ? "Guardando…" : isNew ? "Crear" : "Guardar cambios"}
          </button>
          <button
            type="button"
            onClick={closeEditor}
            disabled={busy}
            className="rounded-lg border border-border px-4 py-2 text-sm font-semibold text-foreground hover:bg-panel-subtle"
          >
            Cancelar
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-10">
      <section aria-label="Resumen de administración">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-xl border border-border bg-panel p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Alumnos registrados
            </p>
            <p className="mt-2 text-3xl font-bold text-foreground">
              {data.registeredStudents}
            </p>
          </article>
          <article className="rounded-xl border border-border bg-panel p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Inscripciones activas
            </p>
            <p className="mt-2 text-3xl font-bold text-emerald-700">
              {data.activeEnrollments}
            </p>
          </article>
          <article className="rounded-xl border border-border bg-panel p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Ingresos estimados cobrados
            </p>
            <p className="mt-2 text-xl font-bold text-foreground">
              {formatRevenue(data.revenueByCurrency)}
            </p>
            <p className="mt-1 text-[11px] text-muted">
              Neto de reembolsos registrados.
            </p>
          </article>
          <article className="rounded-xl border border-border bg-panel p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Curso más popular
            </p>
            <p className="mt-2 text-lg font-bold text-foreground">
              {data.mostPopularCourse ?? "Sin inscripciones activas"}
            </p>
          </article>
        </div>
      </section>

      <section id="alumnos" className="scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Alumnos e inscripciones
            </h2>
            <p className="mt-1 text-sm text-muted">
              Información personal, curso, fecha y estado de pago.
            </p>
          </div>
          <label className="text-xs font-semibold text-muted">
            Filtrar por curso
            <select
              className="mt-1 block min-w-56 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
              value={courseFilter}
              onChange={(event) => setCourseFilter(event.target.value)}
            >
              <option value="todos">Todos los cursos</option>
              {data.catalog.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-panel">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="border-b border-border bg-panel-subtle text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3">Alumno</th>
                <th className="px-4 py-3">Correo</th>
                <th className="px-4 py-3">Curso</th>
                <th className="px-4 py-3">Inscripción</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Pago</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredEnrollments.map((enrollment) => (
                <tr key={enrollment.id}>
                  <td className="px-4 py-3 font-semibold text-foreground">
                    {enrollment.studentName}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {enrollment.studentEmail}
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {enrollment.courseTitle}
                  </td>
                  <td className="px-4 py-3 text-muted">
                    {formatDate(enrollment.enrolledAt)}
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {enrollmentLabel(enrollment.enrollmentStatus)}
                  </td>
                  <td className="px-4 py-3 text-foreground">
                    {paymentLabel(enrollment.paymentStatus)}
                  </td>
                </tr>
              ))}
              {filteredEnrollments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">
                    No hay inscripciones para este filtro.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section id="catalogo" className="scroll-mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-foreground">
              Cursos y packs
            </h2>
            <p className="mt-1 text-sm text-muted">
              Cambia precio, descripción, herramientas, inicio y estado de
              inscripción. Los precios de packs se calculan con su ahorro.
            </p>
          </div>
          <button
            type="button"
            onClick={startCreate}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Añadir curso o pack
          </button>
        </div>

        {notice ? (
          <p
            role="status"
            className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
          >
            {notice}
          </p>
        ) : null}
        {error ? (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </p>
        ) : null}
        {showCreateForm ? renderEditor(true) : null}

        <div className="mt-4 space-y-3">
          {data.catalog.map((course) => (
            <article
              key={course.id}
              className={`rounded-xl border bg-panel p-4 ${
                course.isPack
                  ? "border-amber-400/40"
                  : "border-border"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-foreground">
                      {course.title}
                    </h3>
                    <span className="rounded-full bg-panel-subtle px-2.5 py-1 text-[11px] font-semibold text-muted">
                      {course.isPack ? "Pack" : "Individual"}
                    </span>
                    {course.isPack ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                        Ahorro {course.packDiscountPct} %
                      </span>
                    ) : null}
                    <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand">
                      {courseStateLabel(course.enrollmentState)}
                    </span>
                    {course.publicationStatus === "archivado" ? (
                      <span className="rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700">
                        Archivado
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 text-sm text-muted">
                    {formatCents(course.priceCents, course.currency)} ·{" "}
                    {course.startDate || "Sin fecha de inicio"}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">
                    {course.description}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => editCourse(course)}
                    className="rounded-lg border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-panel-subtle"
                  >
                    Editar
                  </button>
                  {course.publicationStatus !== "archivado" ? (
                    <button
                      type="button"
                      onClick={() => archiveCourse(course)}
                      disabled={busy}
                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                    >
                      Archivar
                    </button>
                  ) : null}
                </div>
              </div>
              {editingCourseId === course.id ? renderEditor(false) : null}
            </article>
          ))}
          {data.catalog.length === 0 ? (
            <p className="rounded-xl border border-border bg-panel p-6 text-sm text-muted">
              No hay cursos disponibles en el catálogo.
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
