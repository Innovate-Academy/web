"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function NoteForm({ id }: { id: string }) {
  const router = useRouter();
  const [nota, setNota] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const texto = nota.trim();

    if (texto.length < 3) {
      setError("Escribe al menos 3 caracteres.");
      return;
    }

    setGuardando(true);
    setError(null);

    try {
      const response = await fetch("/api/profesor/notas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, nota: texto }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se pudo guardar la nota.");
        return;
      }

      setNota("");
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="mt-4">
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Nueva nota interna
        </span>
        <textarea
          value={nota}
          onChange={(event) => setNota(event.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Seguimiento, incidencias, acuerdos con el alumno…"
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm"
        />
      </label>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-muted">
          Solo la ven los profesores. {nota.trim().length}/1000
        </span>
        <button
          type="submit"
          disabled={guardando || nota.trim().length < 3}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {guardando ? "Guardando…" : "Guardar nota"}
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}
    </form>
  );
}
