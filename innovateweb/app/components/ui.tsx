"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  canCohortEnroll,
  extractTaxFromGrossCents,
  formatCents,
  formatLocalizedDate,
  getCohortFreeSeats,
  type CohortRecord,
  type CourseRecord,
} from "../lib/domain";

export function StatusBadge({
  tone = "neutral",
  children,
}: {
  tone?: "neutral" | "success" | "warning" | "danger" | "info";
  children: ReactNode;
}) {
  const styles: Record<typeof tone, { wrap: string; dot: string }> = {
    neutral: { wrap: "bg-gray-100 text-gray-700", dot: "bg-gray-400" },
    success: { wrap: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500" },
    warning: { wrap: "bg-amber-100 text-amber-800", dot: "bg-amber-500" },
    danger: { wrap: "bg-red-100 text-red-700", dot: "bg-red-500" },
    info: { wrap: "bg-brand/10 text-brand", dot: "bg-brand" },
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[tone].wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${styles[tone].dot}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export function LoadingState({ label = "Cargando..." }: { label?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-3 py-10 text-sm text-muted"
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}

export function FormError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="mt-1.5 text-xs font-medium text-red-600"
    >
      {message}
    </p>
  );
}

export function FormField({
  id,
  label,
  hint,
  error,
  required,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-red-600" aria-hidden="true">*</span> : null}
      </label>
      {children}
      {hint && !error ? <p className="mt-1 text-[11px] text-muted">{hint}</p> : null}
      <FormError message={error} />
    </div>
  );
}

export function LegalCheckbox({
  id,
  checked,
  onChange,
  required = false,
  error,
  children,
}: {
  id: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  required?: boolean;
  error?: string | null;
  children: ReactNode;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-background/60 p-3 text-xs leading-relaxed text-foreground transition-colors hover:border-brand/40"
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          required={required}
          className="mt-0.5 h-4 w-4 shrink-0 rounded border-gray-300 accent-brand focus:ring-2 focus:ring-brand"
        />
        <span>{children}</span>
      </label>
      <FormError message={error} />
    </div>
  );
}

export function PriceSummary({
  courseTitle,
  cohortName,
  startDate,
  timezone,
  scheduleText,
  amountCents,
  currency,
  taxRateBps,
}: {
  courseTitle: string;
  cohortName: string;
  startDate: string;
  timezone: string;
  scheduleText: string;
  amountCents: number;
  currency: string;
  taxRateBps: number;
}) {
  const { netCents, taxCents, grossCents } = extractTaxFromGrossCents(
    amountCents,
    taxRateBps
  );
  const taxPct = Math.round(taxRateBps / 100);

  return (
    <div className="rounded-xl border border-border bg-white p-5">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-brand">
        Resumen del pedido
      </p>
      <dl className="mt-4 space-y-2.5 text-xs">
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Curso</dt>
          <dd className="text-right font-semibold text-foreground">{courseTitle}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Cohorte</dt>
          <dd className="text-right font-medium text-foreground">{cohortName}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Inicio</dt>
          <dd className="text-right text-foreground">
            {formatLocalizedDate(startDate, timezone)}
          </dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">Horario</dt>
          <dd className="text-right text-foreground">
            {scheduleText} ({timezone})
          </dd>
        </div>
        <div className="border-t border-border pt-2.5 flex justify-between gap-4">
          <dt className="text-muted">Base imponible</dt>
          <dd className="text-right text-foreground">{formatCents(netCents, currency)}</dd>
        </div>
        <div className="flex justify-between gap-4">
          <dt className="text-muted">IVA incluido ({taxPct} %)</dt>
          <dd className="text-right text-foreground">{formatCents(taxCents, currency)}</dd>
        </div>
        <div className="border-t border-border pt-3 flex justify-between gap-4 text-sm font-bold text-foreground">
          <dt>Total a pagar ({currency})</dt>
          <dd>{formatCents(grossCents, currency)}</dd>
        </div>
      </dl>
      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        Pago único por curso completo, impuestos incluidos. El cobro se procesa de forma segura en Stripe Checkout.
      </p>
    </div>
  );
}

export function CourseStatus({ cohort }: { cohort: CohortRecord | null }) {
  if (!cohort) {
    return <StatusBadge tone="neutral">Próxima edición por anunciar</StatusBadge>;
  }
  const state = canCohortEnroll(cohort);
  const free = getCohortFreeSeats(cohort);

  if (state.reason === "ok") {
    return (
      <StatusBadge tone="success">
        Abierta · {free} {free === 1 ? "plaza libre" : "plazas libres"}
      </StatusBadge>
    );
  }
  if (state.reason === "full") {
    return <StatusBadge tone="warning">Completa · Lista de espera</StatusBadge>;
  }
  if (state.reason === "started") {
    return <StatusBadge tone="neutral">Cohorte iniciada</StatusBadge>;
  }
  return <StatusBadge tone="neutral">Cerrada</StatusBadge>;
}

export function CourseCard({
  course,
  nextCohort,
}: {
  course: CourseRecord;
  nextCohort: CohortRecord | null;
}) {
  const availability = nextCohort ? canCohortEnroll(nextCohort).reason : "closed";
  const ctaLabel =
    availability === "ok"
      ? "Matricularme"
      : availability === "full"
        ? "Lista de espera"
        : "Avísame de la próxima";

  return (
    <article
      className={`flex min-w-0 flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition duration-300 hover:-translate-y-0.5 hover:border-brand/30 hover:shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)] motion-reduce:transform-none ${
        course.is_pack ? "bg-panel/60" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-brand">
          {course.is_pack ? `PACK · ${course.pack_discount_pct}% ahorro` : `${course.area} · ${course.duration_label}`}
        </span>
        <CourseStatus cohort={nextCohort} />
      </div>

      <h3 className="mt-3 text-lg font-bold leading-snug text-foreground">
        {course.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
        {course.short_description}
      </p>

      {course.tools.length > 0 && (
        <p className="mt-3 text-xs leading-relaxed text-muted">
          Herramientas: {course.tools.join(", ")}
        </p>
      )}

      {nextCohort && (
        <p className="mt-1.5 text-xs text-muted">
          Próximo inicio: {formatLocalizedDate(nextCohort.start_date, nextCohort.timezone)}
        </p>
      )}

      <div className="mt-5 border-t border-border pt-4">
        <p className="text-xl font-bold text-foreground">
          {formatCents(nextCohort?.final_price_cents ?? course.price_cents, course.currency)}
        </p>
        <p className="mt-0.5 text-[11px] text-muted">
          Pago único · IVA incluido
        </p>
      </div>

      <div className="mt-auto flex flex-col gap-2.5 pt-5">
        <Link
          href={`/matricula/${course.slug}`}
          className="inline-flex w-full items-center justify-center rounded-xl bg-brand px-4 py-3 text-center text-sm font-semibold text-white shadow-[0_12px_26px_-16px_rgba(59,130,246,0.9)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {ctaLabel}
        </Link>
        <Link
          href={`/curso?c=${encodeURIComponent(course.slug)}`}
          className="self-start rounded-lg text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
        >
          Ver ficha y temario →
        </Link>
      </div>
    </article>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  loading = false,
  danger = false,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-border bg-white p-6 shadow-xl">
        <h2 id="confirm-dialog-title" className="text-lg font-bold text-foreground">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>
        {children ? <div className="mt-4">{children}</div> : null}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-gray-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 ${
              danger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-brand hover:bg-brand-hover"
            }`}
          >
            {loading ? "Procesando..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export function Toast({
  message,
  tone = "info",
  onClose,
}: {
  message: string | null;
  tone?: "success" | "error" | "info";
  onClose: () => void;
}) {
  if (!message) return null;
  const cls =
    tone === "success"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : tone === "error"
        ? "border-red-200 bg-red-50 text-red-900"
        : "border-border bg-white text-foreground";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border px-4 py-3 text-xs font-medium shadow-lg ${cls}`}
    >
      <span className="flex-1">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar aviso"
        className="text-muted hover:text-foreground"
      >
        ✕
      </button>
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (next: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Paginación" className="mt-4 flex items-center justify-between text-xs">
      <span className="text-muted">
        Página {page} de {totalPages}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="rounded-lg border border-border bg-white px-3 py-1.5 font-semibold text-foreground hover:bg-gray-50 disabled:opacity-50"
        >
          Anterior
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          className="rounded-lg border border-border bg-white px-3 py-1.5 font-semibold text-foreground hover:bg-gray-50 disabled:opacity-50"
        >
          Siguiente
        </button>
      </div>
    </nav>
  );
}

export function WithdrawalButton({
  enrollmentId,
  disabled = false,
}: {
  enrollmentId: string;
  disabled?: boolean;
}) {
  if (disabled) {
    return (
      <span className="inline-block rounded-lg border border-border bg-gray-50 px-4 py-2 text-xs font-semibold text-muted">
        Plazo de desistimiento finalizado
      </span>
    );
  }
  return (
    <Link
      href={`/desistimiento?matricula=${encodeURIComponent(enrollmentId)}`}
      className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50"
    >
      Desistir del contrato
    </Link>
  );
}
