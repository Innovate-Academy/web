"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { buscarRespuesta } from "@/app/lib/chatbot/matcher";
import type { ChatEntry, ChatLink } from "@/app/lib/chatbot/types";
import SoporteEnVivo from "./SoporteEnVivo";

const STORAGE_SOPORTE = "innovate_soporte_chat";

interface Mensaje {
  id: string;
  autor: "bot" | "usuario";
  texto: string;
  enlaces?: ChatLink[];
  accionSoporte?: boolean;
}

const BIENVENIDA: Mensaje = {
  id: "bienvenida",
  autor: "bot",
  texto:
    "¡Hola! Soy el asistente de Innovate Academy. Respondo con información oficial de la web. Elige una pregunta o escríbeme la tuya.",
};

const SIN_RESPUESTA =
  "No he encontrado una respuesta exacta para eso. Prueba a reformular la pregunta o escríbenos: el equipo te responde por correo.";

const ENLACES_SOPORTE: ChatLink[] = [
  { texto: "Formulario de soporte", href: "/soporte" },
  { texto: "innovatesoporte2026@gmail.com", href: "mailto:innovatesoporte2026@gmail.com" },
  { texto: "alec.alvarez.lobato@gmail.com", href: "mailto:alec.alvarez.lobato@gmail.com" },
  { texto: "jeanx9022@gmail.com", href: "mailto:jeanx9022@gmail.com" },
];

function nuevoId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export default function ChatWidget({
  entradas,
  sugerenciasIniciales,
}: {
  entradas: ChatEntry[];
  sugerenciasIniciales: string[];
}) {
  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([BIENVENIDA]);
  const [texto, setTexto] = useState("");
  const [sugerencias, setSugerencias] = useState<string[]>(sugerenciasIniciales);
  const [modoSoporte, setModoSoporte] = useState(false);
  const [tieneSoporte, setTieneSoporte] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const finRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!abierto) return;

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    inputRef.current?.focus();

    function alPulsarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") setAbierto(false);
    }

    document.addEventListener("keydown", alPulsarTecla);

    return () => {
      document.body.style.overflow = overflowPrevio;
      document.removeEventListener("keydown", alPulsarTecla);
    };
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    finRef.current?.scrollIntoView({ block: "nearest" });
  }, [mensajes, abierto]);

  function abrir() {
    try {
      setTieneSoporte(Boolean(window.localStorage.getItem(STORAGE_SOPORTE)));
    } catch {
      setTieneSoporte(false);
    }

    setAbierto(true);
  }

  function enviar(valor: string) {
    const consulta = valor.trim();

    if (!consulta) return;

    const resultado = buscarRespuesta(consulta, entradas);
    const respuesta: Mensaje = resultado.mejor
      ? {
          id: nuevoId(),
          autor: "bot",
          texto: resultado.mejor.respuesta,
          enlaces: resultado.mejor.enlaces,
          accionSoporte: resultado.mejor.id === "hablar-con-persona",
        }
      : {
          id: nuevoId(),
          autor: "bot",
          texto: SIN_RESPUESTA,
          enlaces: ENLACES_SOPORTE,
          accionSoporte: true,
        };

    setMensajes((previos) => [
      ...previos,
      { id: nuevoId(), autor: "usuario", texto: consulta },
      respuesta,
    ]);
    setSugerencias(
      resultado.sugerencias
        .map((entrada) => entrada.preguntas[0])
        .filter(Boolean)
        .slice(0, 3)
    );
    setTexto("");
    inputRef.current?.focus();
  }

  function reiniciar() {
    setMensajes([BIENVENIDA]);
    setSugerencias(sugerenciasIniciales);
    setTexto("");
    inputRef.current?.focus();
  }

  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;

  return (
    <>
      {!abierto && (
        <button
          type="button"
          onClick={abrir}
          aria-label="Abrir el asistente de Innovate Academy"
          aria-expanded={abierto}
          aria-controls="chatbot-panel"
          className="fixed bottom-4 right-4 z-[70] flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-[0_18px_40px_-10px_rgba(59,130,246,0.65)] transition-transform hover:scale-105 hover:bg-brand-hover motion-reduce:transform-none touch-target"
        >
          <svg
            className="h-6 w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.4-.7L3 21l1.8-5.2A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
          </svg>
        </button>
      )}

      {abierto && (
        <div
          className={`fixed inset-0 z-[80] flex flex-col ${
            isMobile ? "items-end justify-end" : "items-end justify-end sm:p-4"
          }`}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAbierto(false);
          }}
        >
          <section
            id="chatbot-panel"
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={modoSoporte ? undefined : "chatbot-titulo"}
            aria-label={modoSoporte ? "Soporte en vivo" : undefined}
            className={`flex flex-col overflow-hidden bg-white transition-all duration-300 ${
              isMobile
                ? "w-full h-[85vh] max-h-[85vh] rounded-t-2xl border-t border-border shadow-2xl animate-slide-up"
                : "h-[min(640px,calc(100dvh-2rem))] w-[390px] rounded-2xl border border-border shadow-2xl"
            }`}
          >
            {modoSoporte ? (
              <SoporteEnVivo
                onVolver={() => setModoSoporte(false)}
                onCambioChat={setTieneSoporte}
              />
            ) : (
              <>
                <header className="flex items-center justify-between gap-3 bg-brand px-4 py-3 text-white flex-shrink-0">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15">
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.4-.7L3 21l1.8-5.2A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      <p id="chatbot-titulo" className="truncate text-sm font-bold">
                        Asistente de Innovate Academy
                      </p>
                      <p className="text-[11px] text-white/80">
                        Respuestas claras y rápidas
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={reiniciar}
                      title="Reiniciar conversación"
                      aria-label="Reiniciar conversación"
                      className="rounded-full p-2 text-white/90 transition-colors hover:bg-white/15 hover:text-white touch-target"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                        <path d="M3 3v5h5" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAbierto(false)}
                      aria-label="Cerrar el asistente"
                      className="rounded-full p-2 text-white/90 transition-colors hover:bg-white/15 hover:text-white touch-target"
                    >
                      <svg
                        className="h-5 w-5"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m6 6 12 12M18 6 6 18" />
                      </svg>
                    </button>
                  </div>
                </header>

                {tieneSoporte && (
                  <button
                    type="button"
                    onClick={() => setModoSoporte(true)}
                    className="border-b border-brand/15 bg-brand/5 px-4 py-2.5 text-left text-xs font-semibold text-brand transition-colors hover:bg-brand/10 touch-target"
                  >
                    Tienes una conversación con el equipo abierta. Continuar chat en
                    vivo →
                  </button>
                )}

                <div
                  className="flex-1 space-y-3 overflow-y-auto bg-background px-4 py-4 scrollbar-hide"
                  aria-live="polite"
                  aria-label="Conversación"
                >
                  {mensajes.map((mensaje) => (
                    <div
                      key={mensaje.id}
                      className={
                        mensaje.autor === "usuario"
                          ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-sm leading-relaxed text-white"
                          : "max-w-[88%] rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-sm"
                      }
                    >
                      <p className="whitespace-pre-line">{mensaje.texto}</p>

                      {mensaje.enlaces && mensaje.enlaces.length > 0 && (
                        <div className="mt-2 flex flex-col gap-1">
                          {mensaje.enlaces.map((enlace) =>
                            enlace.href.startsWith("/") ? (
                              <Link
                                key={enlace.href}
                                href={enlace.href}
                                onClick={() => setAbierto(false)}
                                className="text-xs font-semibold text-brand hover:underline touch-target-sm"
                              >
                                {enlace.texto} →
                              </Link>
                            ) : (
                              <a
                                key={enlace.href}
                                href={enlace.href}
                                className="break-all text-xs font-semibold text-brand hover:underline touch-target-sm"
                              >
                                {enlace.texto} →
                              </a>
                            )
                          )}
                        </div>
                      )}

                      {mensaje.accionSoporte && (
                        <button
                          type="button"
                          onClick={() => setModoSoporte(true)}
                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover touch-target"
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.7 8.7 0 0 1-3.4-.7L3 21l1.8-5.2A8.4 8.4 0 0 1 12 3.1a8.4 8.4 0 0 1 9 8.4Z" />
                          </svg>
                          {tieneSoporte ? "Continuar chat en vivo" : "Abrir chat en vivo"}
                        </button>
                      )}
                    </div>
                  ))}

                  {sugerencias.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {sugerencias.map((sugerencia) => (
                        <button
                          key={sugerencia}
                          type="button"
                          onClick={() => enviar(sugerencia)}
                          className="rounded-full border border-brand/25 bg-white px-3 py-1.5 text-left text-[11px] font-semibold leading-snug text-brand transition-colors hover:border-brand/50 hover:bg-brand/5 touch-target-sm"
                        >
                          {sugerencia}
                        </button>
                      ))}
                    </div>
                  )}

                  <div ref={finRef} />
                </div>

                <div className="border-t border-border bg-white px-3 py-3 flex-shrink-0 safe-area-inset">
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      enviar(texto);
                    }}
                    className="flex items-center gap-2"
                  >
                    <label htmlFor="chatbot-entrada" className="sr-only">
                      Escribe tu pregunta
                    </label>
                    <input
                      id="chatbot-entrada"
                      ref={inputRef}
                      value={texto}
                      onChange={(event) => setTexto(event.target.value)}
                      maxLength={300}
                      autoComplete="off"
                      placeholder="Escribe tu pregunta…"
                      className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2.5 text-base sm:text-sm touch-target outline-none transition-colors placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                    <button
                      type="submit"
                      disabled={!texto.trim()}
                      aria-label="Enviar pregunta"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white transition-colors hover:bg-brand-hover disabled:bg-border disabled:text-muted touch-target"
                    >
                      <svg
                        className="h-4 w-4"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="m22 2-7 20-4-9-9-4Z" />
                        <path d="M22 2 11 13" />
                      </svg>
                    </button>
                  </form>

                  <p className="mt-2 text-center text-[10px] text-muted">
                    Información de la web · Si no encuentras tu duda, usa el
                    formulario de soporte.
                  </p>
                </div>
              </>
            )}
          </section>
        </div>
      )}
      <style jsx>{`
        @keyframes slide-up {
          from {
            transform: translateY(100%);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
        .animate-slide-up {
          animation: slide-up 0.3s ease-out;
        }
      `}</style>
    </>
  );
}