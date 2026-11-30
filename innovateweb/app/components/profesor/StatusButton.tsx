"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

const ACCIONES: Record<
  string,
  {
    siguiente: string;
    etiqueta: string;
    titulo: string;
    detalle: string;
    confirmar: string;
    clase: string;
  }
> = {
  "En espera": {
    siguiente: "Cursando",
    etiqueta: "Activar curso",
    titulo: "Activar este curso",
    detalle:
      "El alumno pasará a «Cursando» y recibirá un correo avisándole de que ya puede empezar.",
    confirmar: "Sí, activar",
    clase: "bg-brand text-white hover:bg-brand-hover",
  },
  Cursando: {
    siguiente: "Completado",
    etiqueta: "Marcar completado",
    titulo: "Marcar como completado",
    detalle:
      "El curso quedará como «Completado» y el alumno recibirá un correo de felicitación.",
    confirmar: "Sí, completar",
    clase: "bg-emerald-600 text-white hover:bg-emerald-700",
  },
};

export default function StatusButton({
  id,
  nombre,
  curso,
  estado,
}: {
  id: string;
  nombre: string;
  curso: string;
  estado: string;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const accion = ACCIONES[estado];

  if (!accion) return null;

  async function confirmar() {
    setGuardando(true);
    setError(null);

    try {
      const response = await fetch("/api/profesor/estado", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, estado: accion.siguiente }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se pudo actualizar el estado.");
        return;
      }

      setAbierto(false);
      router.refresh();
    } catch {
      setError("No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setError(null);
          setAbierto(true);
        }}
        className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${accion.clase}`}
      >
        {accion.etiqueta}
      </button>

      {abierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={`estado-${id}`}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !guardando) {
              setAbierto(false);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-border bg-white p-6 shadow-xl">
            <h2 id={`estado-${id}`} className="text-lg font-bold text-foreground">
              {accion.titulo}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              <strong className="text-foreground">{nombre}</strong> · {curso}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {accion.detalle}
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
                onClick={() => setAbierto(false)}
                disabled={guardando}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmar}
                disabled={guardando}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${accion.clase}`}
              >
                {guardando ? "Guardando…" : accion.confirmar}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
