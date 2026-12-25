"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LoadingState, StatusBadge } from "@/app/components/ui";
import { formatCents, formatLocalizedDate } from "@/app/lib/domain";

interface PaymentStatusResponse {
  paymentStatus: string;
  enrollmentStatus: string;
  referenceCode: string;
  amountCents: number;
  currency: string;
  courseTitle: string;
  courseSlug: string;
  cohortName: string;
  cohortStartDate: string;
  cohortTimezone: string;
  cohortOpen: boolean;
}

function PagoResultadoContent() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const [data, setData] = useState<PaymentStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Falta el identificador de sesión de pago.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    let attempts = 0;

    async function fetchStatus() {
      try {
        const res = await fetch(
          `/api/payments/status?session_id=${encodeURIComponent(sessionId!)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          throw new Error("No encontramos esta sesión de pago.");
        }
        const json = (await res.json()) as PaymentStatusResponse;
        if (cancelled) return;
        setData(json);
        setLoading(false);

        if (json.paymentStatus === "PENDIENTE" && attempts < 6) {
          attempts += 1;
          setTimeout(fetchStatus, 2000);
        }
      } catch (err) {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Error al verificar el pago.");
        setLoading(false);
      }
    }

    fetchStatus();
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (loading) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16">
        <LoadingState label="Verificando el resultado del pago en el servidor..." />
      </main>
    );
  }

  if (error || !data) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="rounded-2xl border border-border bg-white p-8">
          <h1 className="text-2xl font-bold">No se pudo verificar el estado</h1>
          <p className="mt-3 text-sm text-muted">{error}</p>
          <Link
            href="/mi-curso"
            className="mt-6 inline-block rounded-lg bg-brand px-5 py-3 text-sm font-semibold text-white"
          >
            Ir a Mi Curso
          </Link>
        </div>
      </main>
    );
  }

  const isConfirmed = data.enrollmentStatus === "ACTIVA" && data.paymentStatus === "PAGADO";
  const isPending = data.paymentStatus === "PENDIENTE" || data.paymentStatus === "CREADO";

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="rounded-2xl border border-border bg-white p-8">
        <StatusBadge
          tone={isConfirmed ? "success" : isPending ? "warning" : "danger"}
        >
          {isConfirmed
            ? "Pago confirmado · Matrícula activa"
            : isPending
              ? "Verificación en curso"
              : `Estado: ${data.paymentStatus}`}
        </StatusBadge>

        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          {isConfirmed
            ? `¡Tu plaza en ${data.courseTitle} está confirmada!`
            : isPending
              ? "Estamos verificando tu pago"
              : "El pago no se completó"}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-muted">
          {isConfirmed
            ? "Hemos recibido la confirmación del webhook de Stripe. Ya puedes acceder al calendario, al enlace de Google Meet y al canal del curso desde Mi Curso. También te enviamos el correo de bienvenida (M-01)."
            : isPending
              ? "Stripe te ha devuelto a la web y estamos esperando la confirmación definitiva mediante webhook. No realices un segundo pago."
              : "No se ha activado la matrícula. Si deseas intentarlo de nuevo y la cohorte sigue abierta, puedes retomar el proceso."}
        </p>

        <dl className="mt-6 space-y-2 rounded-xl border border-border bg-background/70 p-4 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted">Referencia</dt>
            <dd className="font-mono font-semibold">{data.referenceCode}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Curso</dt>
            <dd className="font-semibold">{data.courseTitle}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Cohorte</dt>
            <dd>{data.cohortName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Inicio</dt>
            <dd>{formatLocalizedDate(data.cohortStartDate, data.cohortTimezone)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Importe</dt>
            <dd className="font-semibold">{formatCents(data.amountCents, data.currency)}</dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {isConfirmed ? (
            <Link
              href="/mi-curso"
              className="flex-1 rounded-lg bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Ir a Mi Curso
            </Link>
          ) : data.cohortOpen ? (
            <Link
              href={`/matricula/${data.courseSlug}`}
              className="flex-1 rounded-lg bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Volver a intentar
            </Link>
          ) : null}
          <Link
            href="/soporte"
            className="flex-1 rounded-lg border border-border bg-white py-3 text-center text-sm font-semibold text-foreground hover:bg-gray-50"
          >
            Contactar con Soporte
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PagoResultadoPage() {
  return (
    <Suspense fallback={<LoadingState label="Cargando resultado..." />}>
      <PagoResultadoContent />
    </Suspense>
  );
}
