"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  calculateWithdrawalRefund,
  formatCents,
  formatLocalizedDate,
  isWithdrawalWindowOpen,
  type CohortRecord,
  type CourseRecord,
  type EnrollmentRecord,
  type PaymentRecord,
  type WithdrawalRecord,
} from "../lib/domain";

export interface WithdrawableEnrollment {
  enrollment: EnrollmentRecord;
  course: CourseRecord;
  cohort: CohortRecord;
  payment: PaymentRecord;
  withdrawal: WithdrawalRecord | null;
}

const WITHDRAWAL_LABEL: Record<WithdrawalRecord["status"], string> = {
  pendiente: "Pendiente de revisión",
  aprobado: "Aprobado",
  reembolsado: "Reembolsado",
  rechazado: "Rechazado",
};

export default function DesistimientoClient({
  items,
  preselectedId,
  isLoggedIn,
}: {
  items: WithdrawableEnrollment[];
  preselectedId: string | null;
  isLoggedIn: boolean;
}) {
  const initialId = useMemo(() => {
    if (preselectedId && items.some((item) => item.enrollment.id === preselectedId)) {
      return preselectedId;
    }
    return items.find((item) => !item.withdrawal)?.enrollment.id ?? items[0]?.enrollment.id ?? null;
  }, [items, preselectedId]);

  const [withdrawals, setWithdrawals] = useState<Record<string, WithdrawalRecord | null>>(
    () =>
      Object.fromEntries(
        items.map((item) => [item.enrollment.id, item.withdrawal])
      )
  );
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<{ text: string; tone: "success" | "error" } | null>(
    null
  );

  if (!isLoggedIn) {
    return (
      <div className="rounded-xl border border-border bg-white p-6 text-sm text-muted">
        <p className="font-semibold text-foreground">
          Inicia sesión para desistir de una matrícula
        </p>
        <p className="mt-2">
          Si ya has pagado un curso, entra en tu cuenta para gestionar el
          desistimiento desde esta página.
        </p>
        <Link
          href="/login"
          className="mt-4 inline-flex rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover"
        >
          Iniciar sesión
        </Link>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-white p-6 text-sm text-muted">
        No tienes matrículas con pago que se puedan desistir en este momento.
      </div>
    );
  }

  const selected = items.find((item) => item.enrollment.id === selectedId) ?? items[0];
  const currentWithdrawal = withdrawals[selected.enrollment.id] ?? null;
  const withinWindow = isWithdrawalWindowOpen(
    selected.payment.paid_at ?? selected.enrollment.created_at
  );
  const active = selected.enrollment.status === "ACTIVA";
  const canRequest = active && withinWindow && !currentWithdrawal;
  const estimate = calculateWithdrawalRefund({
    amountCents: selected.payment.amount_cents,
    cohortStartDate: selected.cohort.start_date,
    totalSessions: selected.cohort.total_sessions,
    sessionsDelivered: selected.cohort.sessions_delivered,
  });

  async function handleWithdraw(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !canRequest || !confirm || sending) return;

    setSending(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/enrollments/${encodeURIComponent(selected.enrollment.id)}/withdrawal`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason, confirm: true }),
        }
      );
      const data = (await response.json().catch(() => null)) as
        | { withdrawal?: WithdrawalRecord; error?: string }
        | null;

      if (!response.ok || !data?.withdrawal) {
        throw new Error(data?.error ?? "No se pudo registrar el desistimiento.");
      }

      setWithdrawals((prev) => ({
        ...prev,
        [selected.enrollment.id]: data.withdrawal!,
      }));
      setConfirm(false);
      setReason("");
      setMessage({
        text: "Desistimiento registrado. Te hemos enviado un acuse de recibo.",
        tone: "success",
      });
    } catch (error) {
      setMessage({
        text:
          error instanceof Error
            ? error.message
            : "No se pudo registrar el desistimiento. Intenta de nuevo.",
        tone: "error",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 sm:p-6">
      <h2 className="text-base font-bold text-foreground">
        Gestionar desistimiento
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Selecciona la matrícula sobre la que quieres desistir. El plazo legal es
        de 14 días naturales desde el pago o la contratación.
      </p>

      <div className="mt-4 space-y-2">
        {items.map((item) => {
          const activeItem = item.enrollment.id === selected.enrollment.id;
          const itemWithdrawal = withdrawals[item.enrollment.id];
          return (
            <label
              key={item.enrollment.id}
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-xs transition-colors ${
                activeItem
                  ? "border-brand bg-brand/5"
                  : "border-border hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                name="matricula"
                value={item.enrollment.id}
                checked={activeItem}
                disabled={sending}
                onChange={() => {
                  setSelectedId(item.enrollment.id);
                  setConfirm(false);
                  setReason("");
                  setMessage(null);
                }}
                className="mt-0.5"
              />
              <span>
                <span className="block font-semibold text-foreground">
                  {item.course.title}
                </span>
                <span className="mt-0.5 block text-muted">
                  {item.cohort.internal_name} ·{" "}
                  {formatCents(item.payment.amount_cents, item.payment.currency)}
                  {itemWithdrawal
                    ? ` · ${WITHDRAWAL_LABEL[itemWithdrawal.status]}`
                    : ""}
                </span>
              </span>
            </label>
          );
        })}
      </div>

      <div className="mt-5 rounded-lg border border-border bg-panel p-4 text-xs">
        <p className="font-semibold text-foreground">{selected.course.title}</p>
        <p className="mt-1 text-muted">
          Inicio de cohorte:{" "}
          {formatLocalizedDate(selected.cohort.start_date, selected.cohort.timezone)} ·
          Pago: {formatCents(selected.payment.amount_cents, selected.payment.currency)}
        </p>
        {!currentWithdrawal && (
          <p className="mt-2 text-muted">
            Devolución estimada:{" "}
            <strong className="text-foreground">
              {formatCents(estimate.refundAmountCents, selected.payment.currency)}
            </strong>
            . {estimate.detailText}
          </p>
        )}
      </div>

      {currentWithdrawal ? (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold">
            Desistimiento registrado ({WITHDRAWAL_LABEL[currentWithdrawal.status]})
          </p>
          <p className="mt-1">
            Solicitado el{" "}
            {formatLocalizedDate(
              currentWithdrawal.requested_at,
              selected.cohort.timezone,
              true
            )}{" "}
            · Devolución:{" "}
            {formatCents(
              currentWithdrawal.refund_amount_cents,
              selected.payment.currency
            )}
          </p>
        </div>
      ) : !active ? (
        <p className="mt-4 rounded-lg border border-border bg-gray-50 p-4 text-xs text-muted">
          Esta matrícula no está activa, por lo que no se puede desistir desde
          aquí. Escríbenos si necesitas ayuda.
        </p>
      ) : !withinWindow ? (
        <p className="mt-4 rounded-lg border border-border bg-gray-50 p-4 text-xs text-muted">
          El plazo de 14 días para desistir de esta matrícula ha finalizado.
        </p>
      ) : (
        <form onSubmit={handleWithdraw} className="mt-4 space-y-3">
          <label className="block text-xs font-semibold text-foreground">
            Motivo (opcional)
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              rows={3}
              disabled={sending}
              placeholder="Cuéntanos brevemente el motivo si quieres."
              className="mt-1.5 w-full rounded-lg border border-border bg-white px-3 py-2 text-xs font-normal text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </label>

          <label className="flex items-start gap-2 text-xs text-muted">
            <input
              type="checkbox"
              checked={confirm}
              disabled={sending}
              onChange={(event) => setConfirm(event.target.checked)}
              className="mt-0.5"
            />
            <span>
              Confirmo que deseo desistir del contrato de esta matrícula y
              entiendo que se calculará la devolución según las condiciones
              legales.
            </span>
          </label>

          {message && (
            <p
              role="status"
              className={`rounded-lg p-3 text-xs ${
                message.tone === "success"
                  ? "bg-emerald-50 text-emerald-800"
                  : "bg-red-50 text-red-700"
              }`}
            >
              {message.text}
            </p>
          )}

          <button
            type="submit"
            disabled={!confirm || sending}
            className="rounded-lg bg-brand px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? "Registrando..." : "Desistir del contrato"}
          </button>
        </form>
      )}

      {message && currentWithdrawal && (
        <p
          role="status"
          className={`mt-3 rounded-lg p-3 text-xs ${
            message.tone === "success"
              ? "bg-emerald-50 text-emerald-800"
              : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
