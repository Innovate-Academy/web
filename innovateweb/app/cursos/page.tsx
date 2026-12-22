"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "../utils/supabase/client";

interface Curso {
  id: number | string;
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  estado: string;
  created_at: string;
  duracion_meses: number;
  precio: string;
  resultado: string;
  programas: string[];
  orden: number;
  profe_id: string | null;
  Link_videollamada: string | null;
  dispo: boolean;
}

const PACKS = [
  { tag: "PACK / 01", nombre: "Web Starter" },
  { tag: "PACK / 02", nombre: "Backend Starter" },
  { tag: "PACK / 03", nombre: "Creador de Juegos" },
];

export default function Cursos() {
  const [cursos, setCursos] = useState<Curso[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCurso, setSelectedCurso] = useState<Curso | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [acepta, setAcepta] = useState(false);
  const [session, setSession] = useState<{
    name: string;
    email: string;
  } | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);

  useEffect(() => {
    async function cargarSesion() {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json();
        setSession(
          data.user
            ? { name: data.user.name, email: data.user.email }
            : null
        );
      } catch {
        setSession(null);
      } finally {
        setSessionLoading(false);
      }
    }

    cargarSesion();
  }, []);

  useEffect(() => {
    async function cargarCursos() {
      try {
        const supabase = createClient();
        const { data, error: supabaseError } = await supabase
          .from("cursos")
          .select("*")
          .order("orden", { ascending: true });

        if (supabaseError) {
          throw supabaseError;
        }

        setCursos((data ?? []) as Curso[]);
      } catch (err) {
        console.error("Error al cargar los cursos:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    cargarCursos();
  }, []);

  return (
    <main>
      <section className="max-w-6xl mx-auto container-mobile pt-10 pb-8 sm:pt-14 sm:pb-10">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">
          Cursos / Aprende a tu ritmo
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl md:text-5xl">
          Tu próximo paso
          <br />
          empieza aquí.
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:mt-5 sm:text-base">
          Nueve cursos para construir tu camino en programación. Elige un curso
          completo o explora nuestros packs.
        </p>
      </section>

      <section className="max-w-6xl mx-auto container-mobile pb-12 sm:pb-16">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight sm:text-2xl">Todos los cursos</h2>
          <span className="text-xs text-muted">{cursos.length} cursos</span>
        </div>

        {loading ? (
          <div className="mt-10 flex items-center justify-center gap-3 text-sm text-muted">
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
            Cargando cursos...
          </div>
        ) : error ? (
          <div className="mt-10 rounded-xl border border-border bg-white p-8 text-center">
            <p className="font-semibold">No se pudieron cargar los cursos.</p>
            <p className="mt-2 text-sm text-muted">Vuelve a intentarlo en unos momentos.</p>
          </div>
        ) : cursos.length === 0 ? (
          <p className="mt-10 text-sm text-muted">No hay cursos disponibles.</p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {cursos.map((curso) => (
              <article
                key={curso.id}
                className={`flex flex-col rounded-xl border border-border bg-white p-6 transition duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:-translate-y-1 hover:scale-[1.015] hover:border-brand/30 hover:shadow-[0_20px_45px_-12px_rgba(15,23,42,0.28)] hover:ring-1 hover:ring-brand/10 motion-reduce:transform-none motion-reduce:transition-none ${
                  !curso.dispo ? "opacity-70 grayscale-[0.6]" : ""
                }`}
              >
                <p className="text-xs font-semibold text-brand">
                  {curso.duracion_meses} meses
                </p>
                <h3 className="mt-3 text-lg font-bold leading-snug">
                  {curso.nombre}
                </h3>
                <p className="mt-2 line-clamp-3 text-sm text-muted">
                  {curso.descripcion}
                </p>

                <p className="mt-6 font-semibold text-gray-900">
                  ${curso.precio}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  Pago único por curso completo
                </p>

                {!curso.dispo ? (
                  <p className="mt-5 self-start text-xs font-semibold text-red-600">
                    No disponible
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCurso(curso);
                        setSubmitted(false);
                        setModalError(null);
                        setAcepta(false);
                        setModalOpen(true);
                      }}
                      className="mt-5 w-full rounded-lg bg-brand py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover touch-target"
                    >
                      Inscribirse
                    </button>
                    <Link
                      href={`/cursos/${curso.slug}/programa`}
                      className="mt-3 self-start text-xs font-semibold text-brand transition-colors hover:text-brand-hover touch-target-sm"
                    >
                      Ver programa →
                    </Link>
                  </>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="max-w-6xl mx-auto container-mobile pb-12 sm:pb-16">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          Un camino, varias posibilidades.
        </h2>
        <p className="mt-2 text-sm text-muted">Explora los packs</p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {PACKS.map((pack) => (
            <article
              key={pack.tag}
              className="rounded-xl border border-transparent bg-panel p-6 transition duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:-translate-y-1 hover:scale-[1.015] hover:border-brand/30 hover:shadow-[0_20px_45px_-12px_rgba(15,23,42,0.28)] hover:ring-1 hover:ring-brand/10 motion-reduce:transform-none motion-reduce:transition-none"
            >
              <p className="text-[11px] font-semibold text-brand">{pack.tag}</p>
              <h3 className="mt-2 text-lg font-bold">{pack.nombre}</h3>
              <p className="mt-2 text-sm text-muted">
                Consulta los cursos incluidos antes de elegir tu pack.
              </p>
              <p className="mt-6 font-semibold text-gray-900">Precio por confirmar</p>
              <button
                type="button"
                className="mt-5 w-full rounded-lg bg-brand py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover touch-target"
              >
                Elegir pack
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto container-mobile pb-16 sm:pb-20">
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          ¿No sabes por dónde empezar?
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
          Cuéntanos qué te gustaría aprender y resuelve tus dudas antes de
          inscribirte.
        </p>
        <Link
          href="/soporte"
          className="mt-4 inline-block text-sm font-semibold text-brand touch-target-sm"
        >
          Hablar con Soporte →
        </Link>
      </section>
      {modalOpen && selectedCurso && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 sm:p-0">
          <div className="w-full max-w-md rounded-xl border border-border bg-white p-6 shadow-xl sm:max-h-[90vh] sm:overflow-y-auto modal-mobile">
            {submitted ? (
              <div className="text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-600">
                  ✓
                </div>
                <p className="mt-4 text-lg font-bold text-foreground">
                  Inscripción enviada
                </p>
                <p className="mt-2 text-sm text-muted">
                  Tu inscripción a <strong>{selectedCurso.nombre}</strong> quedó
                  registrada con el estado:
                </p>
                <span className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                  En espera
                </span>
                <p className="mt-3 text-xs leading-relaxed text-muted">
                  Te avisaremos por correo cuando tu curso sea activado. Puedes
                  seguir el estado en tu panel.
                </p>
                <div className="mt-6 flex flex-col gap-2">
                  <Link
                    href="/mis-cursos"
                    className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover"
                  >
                    Ver mis cursos
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="w-full rounded-lg border border-border py-3 text-sm font-semibold text-muted transition-colors hover:bg-gray-50"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            ) : sessionLoading ? (
              <div className="flex items-center justify-center gap-3 py-10 text-sm text-muted">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-brand border-t-transparent" />
                Comprobando tu sesión...
              </div>
            ) : !session ? (
              <div className="text-center">
                <div className="flex items-center justify-between">
                  <h3 className="text-left text-lg font-bold text-foreground">
                    Inscríbete a {selectedCurso.nombre}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="text-muted hover:text-foreground"
                  >
                    ✕
                  </button>
                </div>
                <div className="mx-auto mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-brand/10 text-brand">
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
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
                <p className="mt-4 text-sm text-muted">
                  Para inscribirte necesitas entrar con tu cuenta de Google.
                  Así tu curso aparece en tu panel y puedes seguir su estado.
                </p>
                <Link
                  href="/login?next=/cursos"
                  className="mt-6 block w-full rounded-lg bg-brand py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover touch-target"
                >
                  Continuar con Google
                </Link>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-foreground">
                    Inscribirse a {selectedCurso.nombre}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="text-muted hover:text-foreground"
                  >
                    ✕
                  </button>
                </div>

                {modalError && (
                  <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                    {modalError}
                  </div>
                )}

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setSubmitting(true);
                    setModalError(null);

                    try {
                      const res = await fetch("/api/inscripcion", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          cursoNombre: selectedCurso.nombre,
                          cursoSlug: selectedCurso.slug,
                        }),
                      });

                      const data = (await res.json().catch(() => null)) as
                        | { error?: string }
                        | null;

                      if (!res.ok) {
                        throw new Error(
                          data?.error ??
                            "No se pudo enviar la inscripción. Intenta de nuevo."
                        );
                      }

                      setSubmitted(true);
                    } catch (err) {
                      setModalError(
                        err instanceof Error
                          ? err.message
                          : "No se pudo enviar la inscripción."
                      );
                    } finally {
                      setSubmitting(false);
                    }
                  }}
                  className="space-y-4"
                >
                  <div className="rounded-lg border border-border bg-gray-50 p-4">
                    <p className="text-xs text-muted">Inscripción a nombre de</p>
                    <p className="mt-1 text-sm font-semibold">{session.name}</p>
                    <p className="text-xs text-muted">{session.email}</p>
                  </div>

                  <p className="text-xs leading-relaxed text-muted">
                    Al enviar, tu inscripción quedará en estado{" "}
                    <strong className="text-foreground">En espera</strong> hasta
                    que el equipo la active. Usaremos tus datos para gestionar la
                    inscripción y el curso.
                  </p>

                    <label className="flex items-start gap-2 text-[11px] leading-relaxed text-muted touch-target">
                      <input
                        type="checkbox"
                        checked={acepta}
                        onChange={(event) => setAcepta(event.target.checked)}
                        required
                        className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600 touch-target"
                      />
                    <span>
                      Declaro que tengo 18 años o soy el padre, madre o tutor
                      legal, y he leído y acepto las{" "}
                      <Link
                        href="/terminos-servicios"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-brand hover:text-brand-hover"
                      >
                        Condiciones de contratación
                      </Link>{" "}
                      y la{" "}
                      <Link
                        href="/privacidad"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-brand hover:text-brand-hover"
                      >
                        Política de privacidad
                      </Link>
                      .
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting || !acepta}
                    className="w-full rounded-lg bg-brand py-3.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60 touch-target"
                  >
                    {submitting ? "Enviando..." : "Enviar inscripción"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}

    </main>
  );
}
