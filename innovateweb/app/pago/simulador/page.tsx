"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoadingState, StatusBadge } from "@/app/components/ui";
import { formatCents } from "@/app/lib/domain";

interface StatusInfo {
  courseTitle: string;
  cohortName: string;
  referenceCode: string;
  amountCents: number;
  currency: string;
}

function SimuladorContent() {
  const params = useSearchParams();
  const router = useRouter();
  const sessionId = params.get("session_id") ?? "";
  const [info, setInfo] = useState<StatusInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError("Falta session_id.");
      setLoading(false);
      return;
    }
    fetch(`/api/payments/status?session_id=${encodeURIComponent(sessionId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Sesión no encontrada"))))
      .then((d) => {
        setInfo(d);
        setLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setLoading(false);
      });
  }, [sessionId]);

  async function trigger(outcome: "paid" | "failed" | "expired") {
    setProcessing(true);
    setError(null);
    try {
      const res = await fetch("/api/payments/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, outcome }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.error ?? "No se pudo simular el webhook.");
      }
      if (outcome === "paid") {
        router.push(`/pago/resultado?session_id=${encodeURIComponent(sessionId)}`);
      } else {
        router.push(`/pago/cancelado?session_id=${encodeURIComponent(sessionId)}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado.");
      setProcessing(false);
    }
  }

  if (loading) return <LoadingState label="Preparando pasarela en modo prueba..." />;

  if (error || !info) {
    return (
      <main className="mx-auto max-w-lg px-6 py-16">
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-800">
          {error ?? "Sesión no disponible."}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-14">
      <div className="rounded-2xl border border-border bg-white p-8 shadow-sm">
        <StatusBadge tone="info">Modo de prueba · Simulador de Stripe Checkout</StatusBadge>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Pasarela de prueba local
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-muted">
          No hay una clave <code className="font-mono">STRIPE_SECRET_KEY</code> configurada en el entorno. Este simulador envía un evento webhook firmado a <code className="font-mono">/api/webhooks/stripe</code> para probar el flujo real de activación, deduplicación y correos.
        </p>

        <dl className="mt-6 space-y-2 rounded-xl border border-border bg-background/70 p-4 text-xs">
          <div className="flex justify-between">
            <dt className="text-muted">Curso</dt>
            <dd className="font-semibold">{info.courseTitle}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Cohorte</dt>
            <dd>{info.cohortName}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Referencia</dt>
            <dd className="font-mono">{info.referenceCode}</dd>
          </div>
          <div className="flex justify-between text-sm font-bold pt-2 border-t border-border">
            <dt>Importe</dt>
            <dd>{formatCents(info.amountCents, info.currency)}</dd>
          </div>
        </dl>

        <div className="mt-6 space-y-2.5">
          <button
            type="button"
            disabled={processing}
            onClick={() => trigger("paid")}
            className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
          >
            {processing ? "Enviando webhook..." : "Simular pago completado (checkout.session.completed)"}
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => trigger("failed")}
            className="w-full rounded-lg border border-border bg-white py-2.5 text-xs font-semibold text-foreground hover:bg-gray-50 disabled:opacity-50"
          >
            Simular pago fallido (async_payment_failed)
          </button>
          <button
            type="button"
            disabled={processing}
            onClick={() => trigger("expired")}
            className="w-full rounded-lg border border-border bg-white py-2.5 text-xs font-semibold text-muted hover:bg-gray-50 disabled:opacity-50"
          >
            Simular sesión caducada (libera la plaza)
          </button>
        </div>
      </div>
    </main>
  );
}

export default function PagoSimuladorPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <SimuladorContent />
    </Suspense>
  );
}
