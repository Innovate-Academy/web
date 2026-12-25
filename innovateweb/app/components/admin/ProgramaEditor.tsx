"use client";

import { useState } from "react";
import type { ModuloAdmin } from "@/app/lib/admin-cursos";

const inputClass =
  "mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm";

const labelClass =
  "text-xs font-semibold uppercase tracking-wide text-muted";

const vacio = {
  mes: "1",
  titulo: "",
  contenido: "",
  descripcion: "",
  orden: "0",
};

export default function ProgramaEditor({
  cursoId,
  modulos: iniciales,
}: {
  cursoId: number;
  modulos: ModuloAdmin[];
}) {
  const [modulos, setModulos] = useState(iniciales);
  const [nuevo, setNuevo] = useState(vacio);
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function agregar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setCreando(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/admin/programas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ curso_id: cursoId, ...nuevo }),
      });

      const datos = (await respuesta.json().catch(() => ({}))) as {
        id?: number;
        error?: string;
      };

      if (!respuesta.ok || !datos.id) {
        setError(datos.error ?? "No se pudo añadir el módulo.");
        return;
      }

      setModulos((actuales) => [
        ...actuales,
        {
          id: datos.id as number,
          curso_id: cursoId,
          mes: Number(nuevo.mes) || 0,
          titulo: nuevo.titulo.trim(),
          contenido: nuevo.contenido.trim(),
          descripcion: nuevo.descripcion.trim() || null,
          orden: Number(nuevo.orden) || 0,
        },
      ]);
      setNuevo(vacio);
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setCreando(false);
    }
  }

  function actualizado(modulo: ModuloAdmin) {
    setModulos((actuales) =>
      actuales.map((item) => (item.id === modulo.id ? modulo : item))
    );
  }

  function eliminado(id: number) {
    setModulos((actuales) => actuales.filter((item) => item.id !== id));
  }

  return (
    <section className="mt-6 rounded-xl border border-border bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Programa del curso
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Bloques mensuales que aparecen en la ficha pública del curso.
          </p>
        </div>
        <span className="rounded-full bg-panel px-3 py-1 text-xs font-semibold text-muted">
          {modulos.length} {modulos.length === 1 ? "módulo" : "módulos"}
        </span>
      </div>

      {modulos.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border bg-panel px-4 py-6 text-center text-sm text-muted">
          Este curso todavía no tiene módulos.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {modulos.map((modulo) => (
            <ModuloItem
              key={modulo.id}
              modulo={modulo}
              onSaved={actualizado}
              onDeleted={eliminado}
            />
          ))}
        </div>
      )}

      <form
        onSubmit={agregar}
        className="mt-6 rounded-lg border border-border bg-panel p-4"
      >
        <p className="text-sm font-semibold text-foreground">
          Añadir un módulo
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Mes</span>
            <input
              type="number"
              min={1}
              max={60}
              step={1}
              value={nuevo.mes}
              onChange={(event) =>
                setNuevo((actual) => ({ ...actual, mes: event.target.value }))
              }
              required
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Orden</span>
            <input
              type="number"
              min={0}
              step={1}
              value={nuevo.orden}
              onChange={(event) =>
                setNuevo((actual) => ({ ...actual, orden: event.target.value }))
              }
              required
              className={inputClass}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className={labelClass}>Título</span>
            <input
              value={nuevo.titulo}
              onChange={(event) =>
                setNuevo((actual) => ({ ...actual, titulo: event.target.value }))
              }
              required
              placeholder="Bloque 1 — HTML5: estructura web"
              className={inputClass}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className={labelClass}>Contenido</span>
            <textarea
              value={nuevo.contenido}
              onChange={(event) =>
                setNuevo((actual) => ({
                  ...actual,
                  contenido: event.target.value,
                }))
              }
              required
              rows={2}
              className={inputClass}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className={labelClass}>Descripción breve (opcional)</span>
            <textarea
              value={nuevo.descripcion}
              onChange={(event) =>
                setNuevo((actual) => ({
                  ...actual,
                  descripcion: event.target.value,
                }))
              }
              rows={2}
              className={inputClass}
            />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={creando}
          className="mt-3 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {creando ? "Añadiendo…" : "Añadir módulo"}
        </button>
      </form>
    </section>
  );
}

function ModuloItem({
  modulo,
  onSaved,
  onDeleted,
}: {
  modulo: ModuloAdmin;
  onSaved: (modulo: ModuloAdmin) => void;
  onDeleted: (id: number) => void;
}) {
  const [mes, setMes] = useState(String(modulo.mes));
  const [titulo, setTitulo] = useState(modulo.titulo);
  const [contenido, setContenido] = useState(modulo.contenido);
  const [descripcion, setDescripcion] = useState(modulo.descripcion ?? "");
  const [orden, setOrden] = useState(String(modulo.orden));
  const [guardando, setGuardando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setGuardando(true);
    setError(null);

    try {
      const respuesta = await fetch(`/api/admin/programas/${modulo.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mes, titulo, contenido, descripcion, orden }),
      });

      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo guardar el módulo.");
        return;
      }

      onSaved({
        ...modulo,
        mes: Number(mes) || 0,
        titulo: titulo.trim(),
        contenido: contenido.trim(),
        descripcion: descripcion.trim() || null,
        orden: Number(orden) || 0,
      });
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  async function borrar() {
    if (!window.confirm(`¿Eliminar el módulo «${modulo.titulo}»?`)) return;

    setBorrando(true);
    setError(null);

    try {
      const respuesta = await fetch(`/api/admin/programas/${modulo.id}`, {
        method: "DELETE",
      });

      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo eliminar el módulo.");
        return;
      }

      onDeleted(modulo.id);
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setBorrando(false);
    }
  }

  return (
    <details className="group rounded-lg border border-border bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3">
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wide text-brand">
            Mes {modulo.mes} · orden {modulo.orden}
          </span>
          <span className="mt-0.5 block truncate text-sm font-semibold text-foreground">
            {modulo.titulo}
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-muted group-open:hidden">
          Editar
        </span>
        <span className="hidden shrink-0 text-xs font-semibold text-muted group-open:inline">
          Cerrar
        </span>
      </summary>

      <form onSubmit={guardar} className="border-t border-border px-4 py-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={labelClass}>Mes</span>
            <input
              type="number"
              min={1}
              max={60}
              step={1}
              value={mes}
              onChange={(event) => setMes(event.target.value)}
              required
              className={inputClass}
            />
          </label>

          <label className="block">
            <span className={labelClass}>Orden</span>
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

          <label className="block sm:col-span-2">
            <span className={labelClass}>Título</span>
            <input
              value={titulo}
              onChange={(event) => setTitulo(event.target.value)}
              required
              className={inputClass}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className={labelClass}>Contenido</span>
            <textarea
              value={contenido}
              onChange={(event) => setContenido(event.target.value)}
              required
              rows={2}
              className={inputClass}
            />
          </label>

          <label className="block sm:col-span-2">
            <span className={labelClass}>Descripción breve (opcional)</span>
            <textarea
              value={descripcion}
              onChange={(event) => setDescripcion(event.target.value)}
              rows={2}
              className={inputClass}
            />
          </label>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
          >
            {error}
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button
            type="submit"
            disabled={guardando}
            className="rounded-lg bg-brand px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {guardando ? "Guardando…" : "Guardar módulo"}
          </button>

          <button
            type="button"
            onClick={borrar}
            disabled={borrando}
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 disabled:opacity-60"
          >
            {borrando ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </form>
    </details>
  );
}
