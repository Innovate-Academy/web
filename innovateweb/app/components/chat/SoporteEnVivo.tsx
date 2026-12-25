"use client";

import { useEffect, useRef, useState } from "react";
import type { ChatSoporte, MensajeSoporte } from "@/app/lib/chat-soporte";

const STORAGE_KEY = "innovate_soporte_chat";

interface ChatGuardado {
  id: string;
  token: string;
}

interface Formulario {
  nombre: string;
  email: string;
  mensaje: string;
}

function esChatGuardado(valor: unknown): valor is ChatGuardado {
  if (!valor || typeof valor !== "object") return false;

  const objeto = valor as Record<string, unknown>;

  return typeof objeto.id === "string" && typeof objeto.token === "string";
}

function leerGuardado(): ChatGuardado | null {
  try {
    const crudo = window.localStorage.getItem(STORAGE_KEY);

    if (!crudo) return null;

    const parseado = JSON.parse(crudo) as unknown;

    return esChatGuardado(parseado) ? parseado : null;
  } catch {
    return null;
  }
}

function guardarChat(chat: ChatGuardado) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(chat));
  } catch {
    // El navegador puede bloquear el almacenamiento; el chat sigue en memoria.
  }
}

function borrarChat() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Sin almacenamiento disponible.
  }
}

function formatearHora(valor: string): string {
  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) return "";

  return fecha.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SoporteEnVivo({
  onVolver,
  onCambioChat,
}: {
  onVolver: () => void;
  onCambioChat?: (hayChat: boolean) => void;
}) {
  const [guardado, setGuardado] = useState<ChatGuardado | null>(() =>
    leerGuardado()
  );
  const [paso, setPaso] = useState<"cargando" | "form" | "chat">(() =>
    leerGuardado() ? "chat" : "cargando"
  );
  const [chat, setChat] = useState<ChatSoporte | null>(null);
  const [mensajes, setMensajes] = useState<MensajeSoporte[]>([]);
  const [form, setForm] = useState<Formulario>({
    nombre: "",
    email: "",
    mensaje: "",
  });
  const [usuario, setUsuario] = useState<{
    nombre: string;
    email: string;
  } | null>(null);
  const [texto, setTexto] = useState("");
  const [error, setError] = useState("");
  const [avisoEmail, setAvisoEmail] = useState<string | null>(null);
  const [creando, setCreando] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const finRef = useRef<HTMLDivElement>(null);
  const cargandoRef = useRef(false);
  const onCambioChatRef = useRef(onCambioChat);

  useEffect(() => {
    onCambioChatRef.current = onCambioChat;
  }, [onCambioChat]);

  useEffect(() => {
    if (guardado) {
      onCambioChatRef.current?.(true);
      return;
    }

    let vivo = true;

    fetch("/api/auth/session", { cache: "no-store" })
      .then((respuesta) => respuesta.json())
      .then((datos: { user?: { name?: string; email?: string } | null }) => {
        if (!vivo || !datos?.user) return;

        const nombre = String(datos.user.name ?? "").trim();
        const email = String(datos.user.email ?? "").trim();

        if (!email) return;

        setUsuario({ nombre, email });
        setForm((anterior) => ({
          ...anterior,
          nombre: anterior.nombre || nombre,
          email: anterior.email || email,
        }));
      })
      .catch(() => {
        // Si falla la sesión, se piden los datos a mano.
      })
      .finally(() => {
        if (vivo) setPaso("form");
      });

    return () => {
      vivo = false;
    };
  }, [guardado]);

  useEffect(() => {
    if (paso !== "chat" || !guardado) return;

    let vivo = true;

    async function cargar() {
      if (!guardado || cargandoRef.current) return;

      cargandoRef.current = true;

      try {
        const respuesta = await fetch(
          `/api/soporte/chat/${encodeURIComponent(
            guardado.id
          )}?token=${encodeURIComponent(guardado.token)}`,
          { cache: "no-store" }
        );
        const datos = (await respuesta.json()) as {
          error?: string;
          chat?: ChatSoporte;
          messages?: MensajeSoporte[];
        };

        if (!vivo) return;

        if (!respuesta.ok) {
          throw new Error(datos.error ?? "No se pudo cargar la conversación.");
        }

        if (datos.chat) setChat(datos.chat);
        if (Array.isArray(datos.messages)) setMensajes(datos.messages);
        setError("");
      } catch (err) {
        if (vivo) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar la conversación."
          );
        }
      } finally {
        cargandoRef.current = false;
      }
    }

    cargar();

    const intervalo = window.setInterval(() => {
      if (!document.hidden) cargar();
    }, 3000);

    return () => {
      vivo = false;
      window.clearInterval(intervalo);
    };
  }, [paso, guardado]);

  useEffect(() => {
    finRef.current?.scrollIntoView({ block: "nearest" });
  }, [mensajes]);

  async function crear(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (creando) return;

    const nombre = form.nombre.trim();
    const email = form.email.trim();
    const mensaje = form.mensaje.trim();

    if (!nombre || !email || !mensaje) {
      setError("Completa tu nombre, tu correo y el mensaje.");
      return;
    }

    if (mensaje.length < 5) {
      setError("Cuéntanos un poco más (mínimo 5 caracteres).");
      return;
    }

    setCreando(true);
    setError("");

    try {
      const respuesta = await fetch("/api/soporte/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, email, mensaje }),
      });
      const datos = (await respuesta.json()) as {
        error?: string;
        chat?: ChatSoporte;
        token?: string;
        avisoEnviado?: boolean;
      };

      if (!respuesta.ok || !datos.chat || !datos.token) {
        throw new Error(datos.error ?? "No se pudo abrir el chat.");
      }

      const nuevo = { id: String(datos.chat.id), token: String(datos.token) };

      guardarChat(nuevo);
      setGuardado(nuevo);
      setChat(datos.chat);
      setMensajes([
        {
          fecha: datos.chat.fecha,
          autor: "visitante",
          autorEmail: email,
          texto: mensaje,
        },
      ]);
      setAvisoEmail(
        datos.avisoEnviado === false
          ? "La conversación se abrió, pero el aviso por correo no salió. El equipo la verá igualmente en el panel."
          : null
      );
      setForm((anterior) => ({ ...anterior, mensaje: "" }));
      setPaso("chat");
      onCambioChat?.(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo abrir el chat.");
    } finally {
      setCreando(false);
    }
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!guardado || enviando) return;

    const limpio = texto.trim();

    if (!limpio) return;

    setEnviando(true);
    setError("");

    try {
      const respuesta = await fetch(
        `/api/soporte/chat/${encodeURIComponent(guardado.id)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: guardado.token, texto: limpio }),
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

  function empezarOtra() {
    borrarChat();
    setGuardado(null);
    setChat(null);
    setMensajes([]);
    setAvisoEmail(null);
    setTexto("");
    setError("");
    setPaso("form");
    onCambioChat?.(false);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-white px-4 py-2">
        <button
          type="button"
          onClick={onVolver}
          className="rounded-lg px-2 py-1 text-xs font-semibold text-brand hover:bg-brand/5"
        >
          ← Volver al asistente
        </button>
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          Soporte en vivo
        </span>
      </div>

      {paso === "cargando" && (
        <div className="flex flex-1 items-center justify-center px-4 py-8 text-sm text-muted">
          Conectando con soporte…
        </div>
      )}

      {paso === "form" && (
        <form
          onSubmit={crear}
          className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
        >
          <div>
            <h3 className="text-sm font-bold text-foreground">
              Hablar con una persona
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Cuéntanos qué necesitas. Avisaremos al equipo por correo y te
              responderemos en este mismo chat.
            </p>
          </div>

          {usuario ? (
            <p className="rounded-lg border border-border bg-white px-3 py-2 text-xs leading-relaxed text-muted">
              Te responderemos en{" "}
              <strong className="text-foreground">{usuario.email}</strong>.
            </p>
          ) : (
            <>
              <label className="block text-xs font-semibold text-foreground">
                Nombre
                <input
                  value={form.nombre}
                  onChange={(event) =>
                    setForm((anterior) => ({
                      ...anterior,
                      nombre: event.target.value,
                    }))
                  }
                  maxLength={80}
                  autoComplete="name"
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>

              <label className="block text-xs font-semibold text-foreground">
                Correo de contacto
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) =>
                    setForm((anterior) => ({
                      ...anterior,
                      email: event.target.value,
                    }))
                  }
                  maxLength={160}
                  autoComplete="email"
                  className="mt-1 w-full rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-foreground outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
              </label>
            </>
          )}

          <label className="block text-xs font-semibold text-foreground">
            ¿Qué necesitas?
            <textarea
              value={form.mensaje}
              onChange={(event) =>
                setForm((anterior) => ({
                  ...anterior,
                  mensaje: event.target.value,
                }))
              }
              rows={4}
              maxLength={2000}
              placeholder="Explícanos brevemente el problema o la duda."
              className="mt-1 w-full resize-none rounded-lg border border-border bg-white px-3 py-2 text-sm font-normal text-foreground outline-none placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/20"
            />
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={creando}
            className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:bg-border disabled:text-muted"
          >
            {creando ? "Abriendo el chat…" : "Solicitar chat en vivo"}
          </button>

          <p className="text-center text-[10px] leading-relaxed text-muted">
            Al enviar, el equipo recibe un aviso por Gmail. No compartas datos
            sensibles en el chat.
          </p>
        </form>
      )}

      {paso === "chat" && (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="border-b border-border bg-white px-4 py-2">
            <p className="text-xs font-semibold text-foreground">
              {chat?.nombre || "Conversación de soporte"}
            </p>
            <p className="truncate text-[11px] text-muted">
              {chat?.email || ""}
              {chat ? ` · ${chat.estado === "cerrado" ? "Cerrada" : "Abierta"}` : ""}
            </p>
          </div>

          {avisoEmail && (
            <p className="mx-4 mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-800">
              {avisoEmail}
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="mx-4 mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[11px] leading-relaxed text-red-700"
            >
              {error}
            </p>
          )}

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {mensajes.length === 0 && (
              <p className="text-center text-xs text-muted">
                Cargando mensajes…
              </p>
            )}

            {mensajes.map((mensaje, indice) => {
              const propio = mensaje.autor === "visitante";

              return (
                <div
                  key={`${mensaje.fecha}-${indice}`}
                  className={
                    propio
                      ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-sm leading-relaxed text-white"
                      : "max-w-[88%] rounded-2xl rounded-tl-sm border border-border bg-white px-3.5 py-2.5 text-sm leading-relaxed text-foreground shadow-sm"
                  }
                >
                  <p className="whitespace-pre-line">{mensaje.texto}</p>
                  <p
                    className={`mt-1 text-[10px] ${
                      propio ? "text-white/70" : "text-muted"
                    }`}
                  >
                    {propio ? "Tú" : "Equipo"}
                    {formatearHora(mensaje.fecha)
                      ? ` · ${formatearHora(mensaje.fecha)}`
                      : ""}
                  </p>
                </div>
              );
            })}

            <div ref={finRef} />
          </div>

          {chat?.estado === "cerrado" ? (
            <div className="border-t border-border bg-white px-4 py-3">
              <p className="text-xs text-muted">
                El equipo cerró esta conversación.
              </p>
              <button
                type="button"
                onClick={empezarOtra}
                className="mt-2 w-full rounded-lg border border-border bg-white px-4 py-2 text-sm font-semibold text-foreground hover:bg-panel"
              >
                Empezar otra conversación
              </button>
            </div>
          ) : (
            <form
              onSubmit={enviar}
              className="border-t border-border bg-white px-3 py-3"
            >
              <div className="flex items-end gap-2">
                <label htmlFor="soporte-entrada" className="sr-only">
                  Escribe un mensaje
                </label>
                <textarea
                  id="soporte-entrada"
                  value={texto}
                  onChange={(event) => setTexto(event.target.value)}
                  rows={2}
                  maxLength={2000}
                  placeholder="Escribe tu mensaje…"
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
              <p className="mt-2 text-center text-[10px] text-muted">
                Mantén esta ventana abierta para ver las respuestas del equipo.
              </p>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
