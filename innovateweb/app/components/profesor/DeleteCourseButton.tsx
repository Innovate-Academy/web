"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DeleteCourseButton({
  id,
  nombre,
  curso,
  redirigir = false,
}: {
  id: string;
  nombre: string;
  curso: string;
  redirigir?: boolean;
}) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function borrar() {
    setBorrando(true);
    setError(null);

    try {
      const response = await fetch("/api/profesor/eliminar", {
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

      if (redirigir) {
        router.push("/dashboard/profesor/inscripciones");
        router.refresh();
        return;
      }

      router.refresh();
    } catch {
      setError("No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setBorrando(false);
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
        className="whitespace-nowrap rounded-lg border border-red-200 bg-white px-3 py-2.5 text-xs font-semibold text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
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
            if (event.target === event.currentTarget && !borrando) {
              setAbierto(false);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-border bg-white p-6 shadow-xl">
            <h2 id={`eliminar-${id}`} className="text-lg font-bold text-foreground">
              Eliminar este curso
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              <strong className="text-foreground">{nombre}</strong> · {curso}
            </p>

            <ul className="mt-3 space-y-1.5 text-sm leading-relaxed text-muted">
              <li>· Se borrará la inscripción de la hoja de Google.</li>
              <li>· El alumno dejará de verlo en «Mis cursos».</li>
              <li>· Queda registrado en el historial quién lo eliminó.</li>
              <li className="font-semibold text-red-700">
                · No se puede deshacer.
              </li>
            </ul>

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
                disabled={borrando}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={borrar}
                disabled={borrando}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:opacity-60"
              >
                {borrando ? "Eliminando…" : "Sí, eliminar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
