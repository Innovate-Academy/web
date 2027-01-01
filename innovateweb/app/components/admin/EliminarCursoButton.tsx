"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function EliminarCursoButton({
  id,
  nombre,
  slug,
}: {
  id: number;
  nombre: string;
  slug: string;
}) {
  const router = useRouter();
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function borrar() {
    const confirmacion = window.prompt(
      `Esta acción elimina el curso y todos sus módulos.\n\nEscribe el slug «${slug}» para confirmar:`
    );

    if (confirmacion !== slug) {
      if (confirmacion !== null) {
        setError("El slug no coincide. No se ha eliminado nada.");
      }
      return;
    }

    setBorrando(true);
    setError(null);

    try {
      const respuesta = await fetch(`/api/admin/cursos/${id}`, {
        method: "DELETE",
      });

      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo eliminar el curso.");
        return;
      }

      router.push("/panel-gestion-9x7?ok=eliminado");
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBorrando(false);
    }
  }

  return (
    <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5">
      <p className="text-sm font-semibold text-red-800">Eliminar «{nombre}»</p>
      <p className="mt-1 text-xs leading-relaxed text-red-700">
        Se borrarán el curso y su programa. Esta acción no se puede deshacer.
      </p>

      {error && (
        <p role="alert" className="mt-2 text-xs font-semibold text-red-800">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={borrar}
        disabled={borrando}
        className="mt-3 rounded-lg border border-red-300 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
      >
        {borrando ? "Eliminando…" : "Eliminar curso"}
      </button>
    </div>
  );
}
