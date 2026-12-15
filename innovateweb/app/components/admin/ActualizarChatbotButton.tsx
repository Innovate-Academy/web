"use client";

import { useState } from "react";

export default function ActualizarChatbotButton({
  configurado,
}: {
  configurado: boolean;
}) {
  const [estado, setEstado] = useState<"inactivo" | "cargando" | "ok" | "error">(
    "inactivo"
  );
  const [mensaje, setMensaje] = useState<string | null>(null);

  async function actualizar() {
    setEstado("cargando");
    setMensaje(null);

    try {
      const respuesta = await fetch("/api/admin/revalidar", { method: "POST" });
      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setEstado("error");
        setMensaje(datos.error ?? "No se pudo lanzar la actualización.");
        return;
      }

      setEstado("ok");
      setMensaje(
        "Despliegue solicitado. El chatbot se actualizará en uno o dos minutos."
      );
    } catch {
      setEstado("error");
      setMensaje("No se pudo conectar. Inténtalo de nuevo.");
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <p className="text-sm font-semibold text-foreground">Chatbot</p>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        {configurado
          ? "Los cambios se envían al chatbot automáticamente al guardar. También puedes forzar una actualización ahora."
          : "Falta VERCEL_DEPLOY_HOOK_URL en Vercel: el chatbot se actualizará en el próximo despliegue."}
      </p>

      <button
        type="button"
        onClick={actualizar}
        disabled={!configurado || estado === "cargando"}
        className="mt-3 rounded-lg border border-border bg-white px-3.5 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-panel disabled:opacity-50"
      >
        {estado === "cargando" ? "Solicitando…" : "Actualizar chatbot"}
      </button>

      {mensaje && (
        <p
          role="status"
          className={`mt-2 text-xs leading-relaxed ${
            estado === "error" ? "text-red-700" : "text-emerald-700"
          }`}
        >
          {mensaje}
        </p>
      )}
    </div>
  );
}
