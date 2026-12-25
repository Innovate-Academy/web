"use client";

import Link from "next/link";
import { useState } from "react";
import { StatusBadge, Toast, WithdrawalButton } from "../components/ui";
import {
  formatCents,
  formatLocalizedDate,
  isWithdrawalWindowOpen,
  type ChannelMessageRecord,
  type CohortRecord,
  type CourseRecord,
  type EnrollmentRecord,
  type PaymentRecord,
  type WithdrawalRecord,
} from "../lib/domain";

export interface StudentEnrollmentRow {
  enrollment: EnrollmentRecord;
  course: CourseRecord;
  cohort: CohortRecord;
  payment: PaymentRecord | null;
  withdrawal: WithdrawalRecord | null;
  messages: ChannelMessageRecord[];
}

const STATUS_BADGE: Record<
  string,
  { label: string; tone: "success" | "warning" | "danger" | "neutral" | "info" }
> = {
  ACTIVA: { label: "Activa", tone: "success" },
  PENDIENTE_PAGO: { label: "Pendiente de pago", tone: "warning" },
  CADUCADA: { label: "Reserva caducada", tone: "neutral" },
  BAJA: { label: "Baja (desistimiento)", tone: "danger" },
  CANCELADA: { label: "Cancelada", tone: "danger" },
};

export default function MiCursoClient({
  initialRows,
}: {
  initialRows: StudentEnrollmentRow[];
}) {
  const [rows, setRows] = useState<StudentEnrollmentRow[]>(initialRows);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: "success" | "error" | "info" } | null>(null);

  async function handleSendMessage(enrollmentId: string) {
    const body = (drafts[enrollmentId] ?? "").trim();
    if (!body) return;
    setSendingId(enrollmentId);
    try {
      const res = await fetch(`/api/enrollments/${enrollmentId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = (await res.json().catch(() => null)) as {
        message?: ChannelMessageRecord;
        error?: string;
      } | null;
      if (!res.ok || !data?.message) {
        throw new Error(data?.error ?? "No se pudo enviar el mensaje.");
      }
      setRows((prev) =>
        prev.map((row) =>
          row.enrollment.id === enrollmentId
            ? { ...row, messages: [...row.messages, data.message!] }
            : row
        )
      );
      setDrafts((prev) => ({ ...prev, [enrollmentId]: "" }));
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Error al enviar el mensaje.",
        tone: "error",
      });
    } finally {
      setSendingId(null);
    }
  }

  async function handleResumeCheckout(enrollmentId: string) {
    setRetryingId(enrollmentId);
    try {
      const res = await fetch(`/api/enrollments/${enrollmentId}/checkout`, {
        method: "POST",
      });
      const data = (await res.json().catch(() => null)) as {
        checkoutUrl?: string;
        error?: string;
      } | null;
      if (!res.ok || !data?.checkoutUrl) {
        throw new Error(data?.error ?? "No se pudo reabrir la sesión de pago.");
      }
      window.location.href = data.checkoutUrl;
    } catch (err) {
      setToast({
        msg: err instanceof Error ? err.message : "Error al reanudar el pago.",
        tone: "error",
      });
      setRetryingId(null);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="mt-8 rounded-2xl border border-border bg-white p-10 text-center">
        <h2 className="text-xl font-bold text-foreground">Todavía no tienes matrículas</h2>
        <p className="mt-2 mx-auto max-w-md text-sm text-muted">
          Explora nuestro catálogo, elige tu próxima cohorte y matricúlate directamente en la web.
        </p>
        <Link
          href="/cursos"
          className="mt-6 inline-block rounded-lg bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-hover"
        >
          Ver cursos disponibles
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 space-y-6">
      {rows.map(({ enrollment, course, cohort, payment, withdrawal, messages }) => {
        const badge = STATUS_BADGE[enrollment.status] ?? {
          label: enrollment.status,
          tone: "neutral" as const,
        };
        const isActive = enrollment.status === "ACTIVA";
        const isPending = enrollment.status === "PENDIENTE_PAGO";
        const withinWithdrawal = isWithdrawalWindowOpen(
          payment?.paid_at ?? enrollment.created_at
        );

        return (
          <article
            key={enrollment.id}
            className="rounded-2xl border border-border bg-white p-6 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="text-xl font-bold text-foreground">{course.title}</h2>
                  <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                  <span className="font-mono text-[11px] text-muted">
                    {enrollment.reference_code}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  Cohorte: <strong className="text-foreground">{cohort.internal_name}</strong> · Inicio:{" "}
                  {formatLocalizedDate(cohort.start_date, cohort.timezone)} · Horario:{" "}
                  {cohort.schedule_text} ({cohort.timezone})
                </p>
                {payment && (
                  <p className="mt-1 text-xs text-muted">
                    Importe:{" "}
                    <strong className="text-foreground">
                      {formatCents(payment.amount_cents, payment.currency)}
                    </strong>{" "}
                    · Estado de pago: {payment.status}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/curso?c=${encodeURIComponent(course.slug)}`}
                  className="rounded-lg border border-border bg-white px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-gray-50"
                >
                  Ver temario
                </Link>
                {isActive && !withdrawal && (
                  <WithdrawalButton
                    enrollmentId={enrollment.id}
                    disabled={!withinWithdrawal}
                  />
                )}
                {isPending && (
                  <button
                    type="button"
                    disabled={retryingId === enrollment.id}
                    onClick={() => handleResumeCheckout(enrollment.id)}
                    className="rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                  >
                    {retryingId === enrollment.id ? "Abriendo pago..." : "Completar pago"}
                  </button>
                )}
              </div>
            </div>

            {withdrawal && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-bold">
                  Desistimiento registrado ({withdrawal.status})
                </p>
                <p className="mt-1">
                  Solicitado el {formatLocalizedDate(withdrawal.requested_at, cohort.timezone, true)} · Importe de devolución:{" "}
                  <strong>
                    {formatCents(withdrawal.refund_amount_cents, payment?.currency ?? "EUR")}
                  </strong>
                </p>
              </div>
            )}

            {isActive && (
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                <div className="rounded-xl border border-border bg-background/70 p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                    Aula en directo y calendario
                  </h3>
                  <p className="text-xs text-muted">
                    Este enlace es privado para alumnos matriculados en esta cohorte. No lo compartas públicamente.
                  </p>
                  {cohort.meet_link ? (
                    <a
                      href={cohort.meet_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-hover"
                    >
                      Entrar a clase en Google Meet ↗
                    </a>
                  ) : (
                    <p className="text-xs text-muted">
                      El enlace de Google Meet se publicará antes de la primera sesión.
                    </p>
                  )}
                  <div className="pt-2 border-t border-border text-xs text-muted space-y-1">
                    <p>
                      <strong className="text-foreground">Sesiones:</strong>{" "}
                      {cohort.sessions_delivered} impartidas de {cohort.total_sessions} totales
                    </p>
                    <p>
                      <strong className="text-foreground">Profesor:</strong> {cohort.teacher_name}
                    </p>
                    {cohort.classroom_url && (
                      <p>
                        <strong className="text-foreground">Classroom:</strong>{" "}
                        <a
                          href={cohort.classroom_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-brand underline"
                        >
                          Abrir aula
                        </a>
                      </p>
                    )}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background/70 p-4 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-foreground">
                      Canal de comunicación moderado
                    </h3>
                    <span className="text-[11px] text-muted">Sin exposición de teléfonos</span>
                  </div>

                  <div className="mt-3 max-h-48 flex-1 space-y-2 overflow-y-auto pr-1">
                    {messages.length === 0 ? (
                      <p className="text-xs text-muted">
                        Aún no hay mensajes en este canal.
                      </p>
                    ) : (
                      messages.map((msg) => (
                        <div
                          key={msg.id}
                          className="rounded-lg border border-border bg-white p-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">
                              {msg.author_name}{" "}
                              <span className="text-[10px] font-normal text-brand">
                                ({msg.author_role})
                              </span>
                            </span>
                            <span className="text-[10px] text-muted">
                              {formatLocalizedDate(msg.created_at, cohort.timezone, true)}
                            </span>
                          </div>
                          <p className="mt-1 text-muted whitespace-pre-wrap">{msg.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form
                    className="mt-3 flex gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage(enrollment.id);
                    }}
                  >
                    <input
                      type="text"
                      placeholder="Escribe una duda académica..."
                      maxLength={1000}
                      value={drafts[enrollment.id] ?? ""}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [enrollment.id]: e.target.value,
                        }))
                      }
                      className="flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs outline-none focus:border-brand"
                    />
                    <button
                      type="submit"
                      disabled={sendingId === enrollment.id}
                      className="rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
                    >
                      Enviar
                    </button>
                  </form>
                </div>
              </div>
            )}
          </article>
        );
      })}

      <Toast
        message={toast?.msg ?? null}
        tone={toast?.tone ?? "info"}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
