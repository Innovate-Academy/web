"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { anteriorEstado } from "@/app/lib/professor";

const AVANCES: Record<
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

const DETALLE_RETROCESO: Record<string, string> = {
  "En espera":
    "El alumno volverá a «En espera» y recibirá un correo con el motivo que escribas.",
  Cursando:
    "El curso volverá a «Cursando» y el alumno recibirá un correo con el motivo que escribas.",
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
  const [modo, setModo] = useState<"avance" | "retroceso" | null>(null);
  const [motivo, setMotivo] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const avance = AVANCES[estado];
  const retroceso = anteriorEstado(estado);
  const tituloId = `estado-${id}`;
  const motivoValido = motivo.trim().length >= 4;

  function abrir(nuevoModo: "avance" | "retroceso") {
    setError(null);
    setMotivo("");
    setModo(nuevoModo);
  }

  async function enviar(nuevoEstado: string) {
    setGuardando(true);
    setError(null);

    try {
      const response = await fetch("/api/profesor/estado", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          estado: nuevoEstado,
          motivo: modo === "retroceso" ? motivo.trim() : "",
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se pudo actualizar el estado.");
        return;
      }

      setModo(null);
      router.refresh();
    } catch {
      setError("No se pudo conectar. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {avance && (
          <button
            type="button"
            onClick={() => abrir("avance")}
            className={`whitespace-nowrap rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${avance.clase}`}
          >
            {avance.etiqueta}
          </button>
        )}

        {retroceso && (
          <button
            type="button"
            onClick={() => abrir("retroceso")}
            className="whitespace-nowrap rounded-lg border border-border bg-white px-3 py-2.5 text-xs font-semibold text-muted transition-colors hover:border-amber-300 hover:text-amber-800"
          >
            Revertir
          </button>
        )}
      </div>

      {modo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={tituloId}
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 p-4 sm:items-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !guardando) {
              setModo(null);
            }
          }}
        >
          <div className="w-full max-w-sm rounded-xl border border-border bg-white p-6 shadow-xl">
            <h2 id={tituloId} className="text-lg font-bold text-foreground">
              {modo === "avance" && avance
                ? avance.titulo
                : `Retroceder a «${retroceso}»`}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              <strong className="text-foreground">{nombre}</strong> · {curso}
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              {modo === "avance" && avance
                ? avance.detalle
                : DETALLE_RETROCESO[retroceso ?? ""]}
            </p>

            {modo === "retroceso" && (
              <label className="mt-4 block">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                  Motivo (obligatorio)
                </span>
                <textarea
                  value={motivo}
                  onChange={(event) => setMotivo(event.target.value)}
                  rows={3}
                  maxLength={300}
                  placeholder="Ej.: se matriculó por error, faltan datos, etc."
                  className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm"
                />
                <span className="mt-1 block text-[11px] text-muted">
                  Mínimo 4 caracteres · {motivo.length}/300
                </span>
              </label>
            )}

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
                onClick={() => setModo(null)}
                disabled={guardando}
                className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel disabled:opacity-60"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() =>
                  enviar(
                    modo === "avance" && avance
                      ? avance.siguiente
                      : (retroceso as string)
                  )
                }
                disabled={
                  guardando || (modo === "retroceso" && !motivoValido)
                }
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
                  modo === "avance" && avance
                    ? avance.clase
                    : "bg-amber-600 hover:bg-amber-700"
                }`}
              >
                {guardando
                  ? "Guardando…"
                  : modo === "avance" && avance
                    ? avance.confirmar
                    : "Sí, revertir"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
