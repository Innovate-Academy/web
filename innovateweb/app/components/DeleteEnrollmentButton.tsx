"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteEnrollmentButton({
  id,
  curso,
}: {
  id: string;
  curso: string;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function abrir() {
    setError(null);
    setAbierto(true);
  }

  function cerrar() {
    if (eliminando) return;
    setAbierto(false);
    setError(null);
  }

  async function eliminar() {
    setEliminando(true);
    setError(null);

    try {
      const response = await fetch("/api/mis-cursos/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se pudo eliminar el curso.");
        return;
      }

      setAbierto(false);
      router.refresh();
    } catch {
      setError(
        "No se pudo conectar. Revisa tu conexión e inténtalo de nuevo."
      );
    } finally {
      setEliminando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        className="rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50"
      >
        Eliminar curso
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`eliminar-${id}`}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) cerrar();
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-border bg-white p-6 shadow-xl">
            <h2
              id={`eliminar-${id}`}
              className="text-lg font-bold text-foreground"
            >
              ¿Eliminar este curso?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Se borrará tu inscripción a{" "}
              <strong className="text-foreground">{curso}</strong>. Esta acción
              no se puede deshacer.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
              >
                {error}
              </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={cerrar}
                disabled={eliminando}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={eliminar}
                disabled={eliminando}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                {eliminando ? "Eliminando…" : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
