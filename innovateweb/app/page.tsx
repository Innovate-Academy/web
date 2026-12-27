import Image from "next/image";
import Link from "next/link";
import Faq from "./components/Faq";
import HomeActions from "./components/HomeActions";

const CURSOS_RECOMENDADOS = [
  {
    slug: "html-css",
    nombre: "HTML / CSS",
    icono: "HC",
    nivel: "Inicial",
    descripcion: "Estructura y diseño web. La base para todo lo demás.",
  },
  {
    slug: "python",
    nombre: "Python",
    icono: "PY",
    nivel: "Desde cero",
    descripcion: "Lógica y Backend. Desde tu primer print hasta APIs.",
  },
  {
    slug: "javascript",
    nombre: "JavaScript",
    icono: "JS",
    nivel: "Intermedio",
    descripcion: "Interactividad y Frontend fluido y moderno.",
  },
];

const BENEFICIOS = ["Desde cero", "Paso a paso", "Proyectos reales"];

const CARD_HOVER =
  "transition duration-[400ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform hover:-translate-y-1 hover:scale-[1.015] hover:border-brand/30 hover:shadow-[0_20px_45px_-12px_rgba(15,23,42,0.28)] hover:ring-1 hover:ring-brand/10 motion-reduce:transform-none motion-reduce:transition-none";

export default function Home() {
  return (
    <main>
      <section className="mx-auto max-w-6xl px-4 pb-12 pt-7 sm:px-6 sm:pb-14 sm:pt-12 md:pt-16">
        <div className="grid items-center gap-9 sm:gap-12 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 rounded-full border border-brand/15 bg-brand/5 px-3 py-1 text-[11px] font-semibold text-brand sm:text-xs">
              <span
                className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                aria-hidden="true"
              />
              Academia de programación
            </p>

            <h1 className="mt-4 text-[1.9rem] font-bold leading-[1.12] tracking-[-0.03em] sm:mt-6 sm:text-4xl md:text-5xl">
              De tu primer <span className="font-mono">print()</span>{" "}
              <span className="sm:block">a un stack completo.</span>
            </h1>

            <p className="mt-4 max-w-md text-[15px] leading-7 text-muted sm:mt-5">
              Enseñamos a programar desde cero: lógica, Backend y Frontend, con
              clases en vivo, seguimiento cercano y proyectos reales.
            </p>

            <HomeActions />

            <ul className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-medium text-muted sm:mt-6">
              {BENEFICIOS.map((beneficio) => (
                <li key={beneficio} className="flex items-center gap-1.5">
                  <svg
                    className="h-3.5 w-3.5 text-emerald-500"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                  {beneficio}
                </li>
              ))}
            </ul>

            <div className="mt-6 inline-flex items-center gap-3 rounded-xl border border-border bg-white px-3.5 py-2.5 shadow-[0_8px_20px_-16px_rgba(15,23,42,0.5)]">
              <span className="text-[11px] text-muted">Patrocinado por</span>
              <span className="flex items-center gap-1.5">
                <Image
                  src="/solarcloud.svg"
                  alt=""
                  width={22}
                  height={22}
                />
                <span className="text-xs font-semibold">SolarCloud</span>
              </span>
            </div>
          </div>

          <div className="relative min-w-0">
            <div
              className="absolute inset-x-8 -bottom-4 h-20 rounded-full bg-brand/15 blur-3xl sm:inset-x-10 sm:-bottom-6 sm:h-24"
              aria-hidden="true"
            />
            <div className="relative min-w-0 overflow-hidden rounded-2xl border border-slate-800/80 bg-[#11151b] shadow-[0_30px_70px_-25px_rgba(15,23,42,0.55)]">
              <div className="flex items-center gap-2 px-4 py-3 sm:px-5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                <span className="ml-auto font-mono text-[10px] text-slate-500 sm:text-[11px]">
                  aprendizaje.py
                </span>
              </div>
              <pre className="overflow-x-auto px-4 pb-5 pt-1 font-mono text-[11px] leading-[1.85] text-slate-300 sm:px-5 sm:pb-6 sm:text-[13px]">
                <code>
                  <span className="block text-slate-500">{"// mes 1"}</span>
                  <span className="block">
                    <span className="text-sky-400">print</span>
                    <span className="text-slate-400">(</span>
                    <span className="text-amber-300">
                      &quot;Hola, mundo&quot;
                    </span>
                    <span className="text-slate-400">)</span>
                  </span>
                  <span className="block">&nbsp;</span>
                  <span className="block text-slate-500">{"// mes 4"}</span>
                  <span className="block">
                    <span className="text-sky-400">def</span>{" "}
                    <span className="text-amber-200">ruta_aprendizaje</span>
                    <span className="text-slate-400">():</span>
                  </span>
                  <span className="block pl-5">
                    <span className="text-fuchsia-400">return</span>{" "}
                    <span className="text-sky-400">app.get</span>
                    <span className="text-slate-400">(</span>
                    <span className="text-amber-300">&quot;/cursos&quot;</span>
                    <span className="text-slate-400">)</span>
                  </span>
                  <span className="block">&nbsp;</span>
                  <span className="block text-slate-500">{"// mes 6"}</span>
                  <span className="block">
                    <span className="text-sky-400">
                      export default function
                    </span>{" "}
                    <span className="text-amber-200">App</span>
                    <span className="text-slate-400">() {"{"}</span>
                  </span>
                  <span className="block pl-5">
                    <span className="text-fuchsia-400">return</span>{" "}
                    <span className="text-orange-300">
                      &lt;Curso activo /&gt;
                    </span>
                  </span>
                  <span className="block text-slate-400">{"}"}</span>
                </code>
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 sm:pb-16">
        <div className="border-t border-border pt-9 sm:pt-12">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            <span
              className="h-1.5 w-1.5 rounded-full bg-amber-400"
              aria-hidden="true"
            />
            Cursos · Información
          </p>
          <h2 className="mt-3 text-[1.45rem] font-bold tracking-tight sm:text-2xl">
            Cursos Recomendados
          </h2>
          <p className="mt-1.5 text-sm text-muted">Empieza por el que quieras.</p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
            {CURSOS_RECOMENDADOS.map((curso) => (
              <article
                key={curso.slug}
                className={`group flex min-w-0 flex-col rounded-2xl border border-border bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${CARD_HOVER}`}
              >
                <div className="flex items-start justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-50 to-indigo-100 text-xs font-bold text-brand ring-1 ring-brand/10">
                    {curso.icono}
                  </span>
                  <Link
                    href={`/cursos/${curso.slug}/programa`}
                    aria-label={`Ver información de ${curso.nombre}`}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted transition-colors hover:border-brand/30 hover:bg-panel hover:text-brand"
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      aria-hidden="true"
                    >
                      <path
                        d="M7 17 17 7M9 7h8v8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </div>

                <p className="mt-4 inline-flex w-fit items-center rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-200/60">
                  {curso.nivel}
                </p>
                <h3 className="mt-3 text-base font-bold">{curso.nombre}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {curso.descripcion}
                </p>

                <div className="mt-auto pt-5">
                  <Link
                    href={`/cursos/${curso.slug}/programa`}
                    className="inline-flex items-center gap-1.5 rounded-lg text-xs font-semibold text-brand transition-colors hover:text-brand-hover"
                  >
                    Ver información
                    <span
                      aria-hidden="true"
                      className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                    >
                      →
                    </span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20">
        <div className="border-t border-border pt-9 sm:pt-12">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            <span
              className="h-1.5 w-1.5 rounded-full bg-amber-400"
              aria-hidden="true"
            />
            FAQ
          </p>
          <h2 className="mt-3 text-[1.45rem] font-bold tracking-tight sm:text-2xl">
            Preguntas frecuentes
          </h2>
          <p className="mt-1.5 text-sm text-muted">Dudas comunes</p>

          <Faq />
        </div>
      </section>
    </main>
  );
}
