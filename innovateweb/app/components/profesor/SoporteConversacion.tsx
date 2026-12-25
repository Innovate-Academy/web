"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatSoporte, MensajeSoporte } from "@/app/lib/chat-soporte";
import { formatearFechaHora } from "@/app/lib/professor";

function autorEtiqueta(mensaje: MensajeSoporte): string {
  if (mensaje.autor === "visitante") return "Visitante";
  if (mensaje.autorEmail) return mensaje.autorEmail;
  return "Equipo";
}

export default function SoporteConversacion({
  id,
  chatInicial,
  mensajesIniciales,
}: {
  id: string;
  chatInicial: ChatSoporte;
  mensajesIniciales: MensajeSoporte[];
}) {
  const [chat, setChat] = useState<ChatSoporte>(chatInicial);
  const [mensajes, setMensajes] = useState<MensajeSoporte[]>(mensajesIniciales);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);
  const cargandoRef = useRef(false);

  const cargar = useCallback(async () => {
    if (cargandoRef.current) return;

    cargandoRef.current = true;

    try {
      const respuesta = await fetch(
        `/api/profesor/soporte/${encodeURIComponent(id)}`,
        { cache: "no-store" }
      );
      const datos = (await respuesta.json()) as {
        error?: string;
        chat?: ChatSoporte;
        messages?: MensajeSoporte[];
      };

      if (!respuesta.ok) {
        throw new Error(datos.error ?? "No se pudo actualizar la conversación.");
      }

      if (datos.chat) setChat(datos.chat);
      if (Array.isArray(datos.messages)) setMensajes(datos.messages);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo actualizar la conversación."
      );
    } finally {
      cargandoRef.current = false;
    }
  }, [id]);

  useEffect(() => {
    const intervalo = window.setInterval(() => {
      if (!document.hidden) cargar();
    }, 4000);

    return () => window.clearInterval(intervalo);
  }, [cargar]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: "nearest" });
  }, [mensajes]);

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const limpio = texto.trim();

    if (!limpio || enviando) return;

    setEnviando(true);
    setError("");

    try {
      const respuesta = await fetch(
        `/api/profesor/soporte/${encodeURIComponent(id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texto: limpio }),
        }
      );
      const datos = (await respuesta.json()) as {
        error?: string;
        message?: MensajeSoporte;
        chat?: ChatSoporte;
      };

      if (!respuesta.ok || !datos.message) {
        throw new Error(datos.error ?? "No se pudo enviar el mensaje.");
      }

      setMensajes((anteriores) => [...anteriores, datos.message as MensajeSoporte]);
      if (datos.chat) setChat(datos.chat);
      setTexto("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo enviar el mensaje."
      );
    } finally {
      setEnviando(false);
    }
  }

  async function cerrar() {
    if (cerrando) return;

    if (!window.confirm("¿Cerrar esta conversación? El visitante no podrá seguir escribiendo.")) {
      return;
    }

    setCerrando(true);
    setError("");

    try {
      const respuesta = await fetch(
        `/api/profesor/soporte/${encodeURIComponent(id)}/cerrar`,
        { method: "POST" }
      );
      const datos = (await respuesta.json()) as {
        error?: string;
        chat?: ChatSoporte;
      };

      if (!respuesta.ok || !datos.chat) {
        throw new Error(datos.error ?? "No se pudo cerrar la conversación.");
      }

      setChat(datos.chat);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cerrar la conversación."
      );
    } finally {
      setCerrando(false);
    }
  }

  const abierta = chat.estado !== "cerrado";

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-white">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold text-foreground">
            {chat.nombre || "Visitante"}
          </h1>
          <p className="truncate text-xs text-muted">
            <a href={`mailto:${chat.email}`} className="hover:underline">
              {chat.email}
            </a>
            {" · "}
            Iniciada el {formatearFechaHora(chat.fecha)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              abierta ? "bg-emerald-50 text-emerald-700" : "bg-panel text-muted"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                abierta ? "bg-emerald-500" : "bg-muted"
              }`}
              aria-hidden="true"
            />
            {abierta ? "Abierta" : "Cerrada"}
          </span>

          {abierta && (
            <button
              type="button"
              onClick={cerrar}
              disabled={cerrando}
              className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-panel disabled:text-muted"
            >
              {cerrando ? "Cerrando…" : "Cerrar chat"}
            </button>
          )}
        </div>
      </header>

      {error && (
        <p
          role="alert"
          className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-xs leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}

      <div className="h-[min(55vh,460px)] space-y-3 overflow-y-auto px-4 py-4">
        {mensajes.length === 0 && (
          <p className="text-center text-sm text-muted">
            Todavía no hay mensajes.
          </p>
        )}

        {mensajes.map((mensaje, indice) => {
          const equipo = mensaje.autor !== "visitante";

          return (
            <div
              key={`${mensaje.fecha}-${indice}`}
              className={
                equipo
                  ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-sm leading-relaxed text-white"
                  : "max-w-[88%] rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-sm"
              }
            >
              <p className="whitespace-pre-line">{mensaje.texto}</p>
              <p
                className={`mt-1 text-[10px] ${
                  equipo ? "text-white/70" : "text-muted"
                }`}
              >
                {autorEtiqueta(mensaje)}
                {mensaje.fecha
                  ? ` · ${formatearFechaHora(mensaje.fecha)}`
                  : ""}
              </p>
            </div>
          );
        })}

        <div ref={finRef} />
      </div>

      {abierta ? (
        <form onSubmit={enviar} className="border-t border-border px-3 py-3">
          <div className="flex items-end gap-2">
            <label htmlFor="soporte-staff-entrada" className="sr-only">
              Responder al visitante
            </label>
            <textarea
              id="soporte-staff-entrada"
              value={texto}
              onChange={(event) => setTexto(event.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Escribe tu respuesta…"
              className="min-w-0 flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-base text-foreground outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20 sm:text-sm"
            />
            <button
              type="submit"
              disabled={!texto.trim() || enviando}
              className="flex h-10 shrink-0 items-center justify-center rounded-xl bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:bg-border disabled:text-muted"
            >
              {enviando ? "…" : "Enviar"}
            </button>
          </div>
        </form>
      ) : (
        <p className="border-t border-border px-4 py-3 text-xs text-muted">
          Esta conversación está cerrada. El visitante puede abrir otra si
          necesita más ayuda.
        </p>
      )}
    </div>
  );
}
