"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CursoAdmin, ProfesorOpcion } from "@/app/lib/admin-cursos";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm";

const labelClass =
  "text-xs font-semibold uppercase tracking-wide text-muted";

export default function CursoForm({
  modo,
  curso,
  profesores,
}: {
  modo: "crear" | "editar";
  curso?: CursoAdmin;
  profesores: ProfesorOpcion[];
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(curso?.nombre ?? "");
  const [slug, setSlug] = useState(curso?.slug ?? "");
  const [descripcion, setDescripcion] = useState(curso?.descripcion ?? "");
  const [resultado, setResultado] = useState(curso?.resultado ?? "");
  const [icono, setIcono] = useState(curso?.icono ?? "");
  const [estado, setEstado] = useState(curso?.estado ?? "activo");
  const [duracion, setDuracion] = useState(
    curso ? String(curso.duracion_meses) : ""
  );
  const [precio, setPrecio] = useState(curso ? String(curso.precio) : "");
  const [orden, setOrden] = useState(curso ? String(curso.orden) : "0");
  const [programas, setProgramas] = useState(
    (curso?.programas ?? []).join("\n")
  );
  const [profeId, setProfeId] = useState(curso?.profe_id ?? "");
  const [link, setLink] = useState(curso?.Link_videollamada ?? "");
  const [dispo, setDispo] = useState(curso?.dispo ?? false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setGuardando(true);
    setError(null);

    const payload = {
      nombre,
      slug,
      descripcion,
      resultado,
      icono,
      estado,
      duracion_meses: duracion,
      precio,
      orden,
      programas,
      profe_id: profeId,
      Link_videollamada: link,
      dispo,
    };

    try {
      const respuesta = await fetch(
        modo === "crear" ? "/api/admin/cursos" : `/api/admin/cursos/${curso?.id}`,
        {
          method: modo === "crear" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo guardar el curso.");
        return;
      }

      router.push(`/panel-gestion-9x7?ok=${modo === "crear" ? "creado" : "guardado"}`);
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={guardar}
      className="rounded-xl border border-border bg-white p-5 sm:p-6"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className={labelClass}>Nombre del curso</span>
          <input
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            required
            maxLength={120}
            placeholder="HTML / CSS"
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Slug (URL)</span>
          <input
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="html-css"
            className={inputClass}
          />
          <span className="mt-1 block text-[11px] text-muted">
            Se usa en /cursos/[slug]/programa. Si lo dejas vacío se genera desde
            el nombre.
          </span>
        </label>

        <label className="block">
          <span className={labelClass}>Icono / etiqueta corta</span>
          <input
            value={icono}
            onChange={(event) => setIcono(event.target.value)}
            maxLength={30}
            placeholder="HTML"
            className={inputClass}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelClass}>Descripción</span>
          <textarea
            value={descripcion}
            onChange={(event) => setDescripcion(event.target.value)}
            required
            rows={3}
            placeholder="Qué se trabaja en el curso, en dos o tres frases."
            className={inputClass}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelClass}>Resultado / objetivo</span>
          <textarea
            value={resultado}
            onChange={(event) => setResultado(event.target.value)}
            required
            rows={3}
            placeholder="Qué sabrá hacer el alumno al terminar."
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Duración (meses)</span>
          <input
            type="number"
            min={1}
            max={60}
            step={1}
            value={duracion}
            onChange={(event) => setDuracion(event.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Precio final (€)</span>
          <input
            type="number"
            min={0}
            step="0.01"
            value={precio}
            onChange={(event) => setPrecio(event.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Orden en el catálogo</span>
          <input
            type="number"
            min={0}
            step={1}
            value={orden}
            onChange={(event) => setOrden(event.target.value)}
            required
            className={inputClass}
          />
        </label>

        <label className="block">
          <span className={labelClass}>Estado</span>
          <select
            value={estado}
            onChange={(event) => setEstado(event.target.value)}
            className={inputClass}
          >
            <option value="activo">Activo</option>
            <option value="inactivo">Inactivo</option>
          </select>
        </label>

        <label className="block">
          <span className={labelClass}>Profesor</span>
          <select
            value={profeId}
            onChange={(event) => setProfeId(event.target.value)}
            className={inputClass}
          >
            <option value="">Sin asignar</option>
            {profesores.map((profesor) => (
              <option key={profesor.id} value={profesor.id}>
                {profesor.nombre}
                {profesor.email ? ` — ${profesor.email}` : ""}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className={labelClass}>Enlace de videollamada</span>
          <input
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://meet.google.com/…"
            className={inputClass}
          />
        </label>

        <label className="block sm:col-span-2">
          <span className={labelClass}>Herramientas / programas (una por línea)</span>
          <textarea
            value={programas}
            onChange={(event) => setProgramas(event.target.value)}
            rows={3}
            placeholder={"Visual Studio Code\nGit\nFigma"}
            className={inputClass}
          />
        </label>

        <label className="flex items-start gap-3 rounded-lg border border-border bg-panel p-3 sm:col-span-2">
          <input
            type="checkbox"
            checked={dispo}
            onChange={(event) => setDispo(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-gray-300 text-brand focus:ring-brand"
          />
          <span>
            <span className="block text-sm font-semibold text-foreground">
              Disponible en el catálogo
            </span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              Si está desmarcado, el curso aparece como «no disponible» y el
              chatbot también lo indicará así.
            </span>
          </span>
        </label>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={guardando}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {guardando
            ? "Guardando…"
            : modo === "crear"
              ? "Crear curso"
              : "Guardar cambios"}
        </button>

        <Link
          href="/panel-gestion-9x7"
          className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel"
        >
          Cancelar
        </Link>
      </div>
    </form>
  );
}
