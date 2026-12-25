"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { LoadingState, StatusBadge } from "@/app/components/ui";

function PagoCanceladoContent() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const [courseSlug, setCourseSlug] = useState<string | null>(null);
  const [cohortOpen, setCohortOpen] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/payments/status?session_id=${encodeURIComponent(sessionId)}`, {
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setCourseSlug(d.courseSlug);
          setCohortOpen(Boolean(d.cohortOpen));
        }
      })
      .catch(() => undefined);
  }, [sessionId]);

  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <div className="rounded-2xl border border-border bg-white p-8">
        <StatusBadge tone="warning">Pago no completado</StatusBadge>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">
          Has cancelado el proceso de pago
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">
          No se ha realizado ningún cargo y tu matrícula no está confirmada. Si la cohorte sigue abierta y quedan plazas, puedes volver a intentarlo cuando quieras.
        </p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          {courseSlug && cohortOpen ? (
            <Link
              href={`/matricula/${courseSlug}`}
              className="flex-1 rounded-lg bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Reintentar matrícula
            </Link>
          ) : (
            <Link
              href="/cursos"
              className="flex-1 rounded-lg bg-brand py-3 text-center text-sm font-semibold text-white hover:bg-brand-hover"
            >
              Ver catálogo de cursos
            </Link>
          )}
          <Link
            href="/soporte"
            className="flex-1 rounded-lg border border-border bg-white py-3 text-center text-sm font-semibold text-foreground hover:bg-gray-50"
          >
            Hablar con Soporte
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PagoCanceladoPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <PagoCanceladoContent />
    </Suspense>
  );
}
