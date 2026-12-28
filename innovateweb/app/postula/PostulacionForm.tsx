"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/app/utils/supabase/client";
import {
  EXTENSIONES_PERMITIDAS,
  MAX_TAMANO_ARCHIVO_MB,
  validarArchivo,
} from "./archivos";
import {
  FORMULARIOS,
  type CampoFormulario,
} from "./formularios";
import {
  esEmailValido,
  limpiarLinea,
  validarFormulario,
} from "./validacion";

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-300 px-4 py-3 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm";

const LABEL_CLASS = "mb-2 block text-xs font-semibold text-gray-700";

type Props = {
  areaNombre: string;
  areaTag: string;
  onSent: (datos: { nombre: string; email: string }) => void;
  onCancel: () => void;
  onLoadingChange: (loading: boolean) => void;
};

function formatearTamano(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PostulacionForm({
  areaNombre,
  areaTag,
  onSent,
  onCancel,
  onLoadingChange,
}: Props) {
  const formulario = FORMULARIOS[areaNombre];
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [nombreSimple, setNombreSimple] = useState("");
  const [emailSimple, setEmailSimple] = useState("");
  const [archivos, setArchivos] = useState<File[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [progreso, setProgreso] = useState<string | null>(null);

  function actualizarCampo(id: string, valor: string) {
    setRespuestas((actual) => ({ ...actual, [id]: valor }));
  }

  function agregarArchivos(event: React.ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const seleccionados = Array.from(input.files ?? []);
    input.value = "";

    if (seleccionados.length === 0) return;

    const maxArchivos = formulario?.archivos?.maxArchivos ?? 0;

    if (archivos.length + seleccionados.length > maxArchivos) {
      setError(`Puedes adjuntar como máximo ${maxArchivos} archivos.`);
      return;
    }

    for (const archivo of seleccionados) {
      const validado = validarArchivo(archivo.name, archivo.size);

      if (!validado.ok) {
        setError(validado.error);
        return;
      }
    }

    setError(null);
    setArchivos((actuales) => [...actuales, ...seleccionados]);
  }

  function quitarArchivo(indice: number) {
    setArchivos((actuales) => actuales.filter((_, i) => i !== indice));
  }

  async function subirArchivo(
    archivo: File
  ): Promise<{ nombre: string; path: string }> {
    const metaRespuesta = await fetch("/api/postulaciones/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        puesto: areaNombre,
        nombre: archivo.name,
        tamano: archivo.size,
      }),
    });

    const meta = (await metaRespuesta.json().catch(() => null)) as
      | {
          error?: string;
          path?: string;
          token?: string;
          contentType?: string;
        }
      | null;

    if (
      !metaRespuesta.ok ||
      !meta?.path ||
      !meta?.token ||
      !meta?.contentType
    ) {
      throw new Error(
        meta?.error ??
          "No se pudo preparar la subida del archivo. Intenta de nuevo."
      );
    }

    const supabase = createClient();
    // El servidor decide el Content-Type según la extensión permitida.
    const archivoSeguro = new File([archivo], archivo.name, {
      type: meta.contentType,
    });
    const { error: uploadError } = await supabase.storage
      .from("postulaciones")
      .uploadToSignedUrl(meta.path, meta.token, archivoSeguro, {
        contentType: meta.contentType,
        cacheControl: "3600",
      });

    if (uploadError) {
      throw new Error(
        "No se pudo subir el archivo. Intenta de nuevo o envíalo sin archivos."
      );
    }

    return { nombre: archivo.name, path: meta.path };
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (enviando) return;

    setError(null);

    let nombre = "";
    let email = "";
    let respuestasEnviar: Record<string, string> | undefined;

    if (formulario) {
      const resultado = validarFormulario(
        formulario,
        respuestas,
        areaNombre
      );

      if (!resultado.ok) {
        setError(resultado.error);
        return;
      }

      nombre = resultado.nombre;
      email = resultado.email;
      respuestasEnviar = resultado.valores;
    } else {
      nombre = limpiarLinea(nombreSimple);
      email = limpiarLinea(emailSimple).toLowerCase();

      if (!nombre || !email) {
        setError("Faltan campos requeridos.");
        return;
      }

      if (nombre.length > 120) {
        setError("El nombre es demasiado largo.");
        return;
      }

      if (!esEmailValido(email)) {
        setError("El correo no es válido.");
        return;
      }
    }

    setEnviando(true);
    onLoadingChange(true);

    try {
      const archivosSubidos: { nombre: string; path: string }[] = [];

      for (let i = 0; i < archivos.length; i++) {
        setProgreso(
          `Subiendo archivo ${i + 1} de ${archivos.length}...`
        );
        archivosSubidos.push(await subirArchivo(archivos[i]));
      }

      setProgreso(
        archivosSubidos.length > 0
          ? "Enviando postulación..."
          : null
      );

      const response = await fetch("/api/postulaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          email,
          puesto: areaNombre,
          ...(respuestasEnviar ? { respuestas: respuestasEnviar } : {}),
          archivos: archivosSubidos,
        }),
      });

      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        throw new Error(
          data?.error ??
            "No se pudo enviar la postulación. Intenta de nuevo."
        );
      }

      setProgreso(null);
      setEnviando(false);
      onLoadingChange(false);
      onSent({ nombre, email });
    } catch (err) {
      setProgreso(null);
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo enviar la postulación. Intenta de nuevo."
      );
    } finally {
      setEnviando(false);
      onLoadingChange(false);
    }
  }

  function renderCampo(campo: CampoFormulario) {
    const idCampo = `postulacion-${areaNombre.toLowerCase()}-${campo.id}`;
    const valor = respuestas[campo.id] ?? "";

    if (campo.tipo === "archivos") {
      const maxArchivos = formulario?.archivos?.maxArchivos ?? 5;
      const maxTamano =
        formulario?.archivos?.maxTamanoMb ?? MAX_TAMANO_ARCHIVO_MB;
      return (
        <div key={campo.id}>
          <label htmlFor={idCampo} className={LABEL_CLASS}>
            {campo.label}
          </label>
          <input
            id={idCampo}
            name={campo.id}
            type="file"
            multiple
            disabled={enviando}
            accept={EXTENSIONES_PERMITIDAS.map((ext) => `.${ext}`).join(",")}
            onChange={agregarArchivos}
            className="block w-full cursor-pointer rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-3 text-sm text-gray-700 file:mr-3 file:rounded-md file:border-0 file:bg-brand file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:border-brand/50 disabled:cursor-not-allowed disabled:opacity-60"
          />
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Hasta {maxArchivos} archivos de {maxTamano} MB cada uno. Formatos
            permitidos: imágenes (JPG, PNG, WEBP, GIF), PDF, documentos de
            Office, texto, diseño (PSD, AI, FIG), vídeo (MP4, MOV, WEBM) o
            audio (MP3, WAV).
          </p>

          {archivos.length > 0 && (
            <ul className="mt-3 space-y-2">
              {archivos.map((archivo, indice) => (
                <li
                  key={`${archivo.name}-${indice}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-white px-3 py-2 text-xs"
                >
                  <span className="min-w-0 flex-1 truncate">
                    {archivo.name}{" "}
                    <span className="text-muted">
                      ({formatearTamano(archivo.size)})
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => quitarArchivo(indice)}
                    disabled={enviando}
                    className="shrink-0 font-semibold text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Quitar
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    if (campo.tipo === "radio" && campo.opciones) {
      return (
        <fieldset key={campo.id}>
          <legend className={LABEL_CLASS}>
            {campo.label}
            {campo.requerido && (
              <span className="ml-1 text-red-500" aria-hidden="true">
                *
              </span>
            )}
          </legend>
          <div className="flex flex-col gap-2">
            {campo.opciones.map((opcion) => {
              const idOpcion = `${idCampo}-${opcion
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")}`;

              return (
                <label
                  key={opcion}
                  htmlFor={idOpcion}
                  className="flex cursor-pointer items-center gap-3 rounded-lg border border-gray-200 px-4 py-2.5 text-sm transition-colors hover:border-brand/40 hover:bg-brand/5 has-[:checked]:border-brand has-[:checked]:bg-brand/5"
                >
                  <input
                    id={idOpcion}
                    type="radio"
                    name={campo.id}
                    value={opcion}
                    checked={valor === opcion}
                    onChange={(event) =>
                      actualizarCampo(campo.id, event.target.value)
                    }
                    disabled={enviando}
                    required={campo.requerido}
                    className="h-4 w-4 accent-brand"
                  />
                  <span>{opcion}</span>
                </label>
              );
            })}
          </div>
        </fieldset>
      );
    }

    if (campo.tipo === "textarea") {
      return (
        <div key={campo.id}>
          <label htmlFor={idCampo} className={LABEL_CLASS}>
            {campo.label}
            {campo.requerido && (
              <span className="ml-1 text-red-500" aria-hidden="true">
                *
              </span>
            )}
          </label>
          <textarea
            id={idCampo}
            name={campo.id}
            rows={3}
            value={valor}
            onChange={(event) => actualizarCampo(campo.id, event.target.value)}
            placeholder={campo.placeholder}
            maxLength={campo.maxLength}
            required={campo.requerido}
            disabled={enviando}
            className={`${INPUT_CLASS} resize-y`}
          />
        </div>
      );
    }

    const tipoInput =
      campo.tipo === "email"
        ? "email"
        : campo.tipo === "number"
          ? "number"
          : campo.tipo === "url"
            ? "url"
            : "text";

    return (
      <div key={campo.id}>
        <label htmlFor={idCampo} className={LABEL_CLASS}>
          {campo.label}
          {campo.requerido && (
            <span className="ml-1 text-red-500" aria-hidden="true">
              *
            </span>
          )}
        </label>
        <input
          id={idCampo}
          name={campo.id}
          type={tipoInput}
          value={valor}
          onChange={(event) => actualizarCampo(campo.id, event.target.value)}
          placeholder={campo.placeholder}
          maxLength={campo.maxLength}
          min={campo.min}
          max={campo.max}
          step={campo.tipo === "number" ? 1 : undefined}
          inputMode={campo.tipo === "number" ? "numeric" : undefined}
          autoComplete={campo.autoComplete}
          required={campo.requerido}
          disabled={enviando}
          className={INPUT_CLASS}
        />
      </div>
    );
  }

  return (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-brand">
        Postulación / {areaTag}
      </p>
      <h2
        id="postulacion-titulo"
        className="mt-3 pr-8 text-2xl font-bold tracking-tight"
      >
        Postúlate a {areaNombre}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {formulario
          ? "Completa el formulario con tu información. Revisaremos tus respuestas y te contactaremos por correo."
          : "Déjanos tu nombre y correo electrónico. Te escribiremos con los siguientes pasos."}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6">
        {formulario ? (
          <div className="flex flex-col gap-8">
            {formulario.secciones.map((seccion) => (
              <section key={seccion.titulo} className="flex flex-col gap-4">
                <h3 className="border-b border-border pb-2 text-sm font-bold text-foreground">
                  {seccion.titulo}
                </h3>
                {seccion.campos.map(renderCampo)}
              </section>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div>
              <label htmlFor="postulacion-nombre" className={LABEL_CLASS}>
                Nombre
              </label>
              <input
                id="postulacion-nombre"
                name="nombre"
                type="text"
                placeholder="Tu nombre completo"
                autoComplete="name"
                maxLength={120}
                value={nombreSimple}
                onChange={(event) => setNombreSimple(event.target.value)}
                required
                autoFocus
                disabled={enviando}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label htmlFor="postulacion-email" className={LABEL_CLASS}>
                Correo electrónico
              </label>
              <input
                id="postulacion-email"
                name="email"
                type="email"
                placeholder="tu@ejemplo.com"
                autoComplete="email"
                maxLength={160}
                value={emailSimple}
                onChange={(event) => setEmailSimple(event.target.value)}
                required
                disabled={enviando}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}

        {progreso && (
          <p className="mt-4 text-xs font-semibold text-brand" role="status">
            {progreso}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}

        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Usaremos tus datos para valorar tu candidatura. Más información en la{" "}
          <Link
            href="/privacidad"
            className="font-semibold text-brand hover:text-brand-hover"
          >
            Política de privacidad
          </Link>
          .
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row-reverse">
          <button
            type="submit"
            disabled={enviando}
            className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:bg-gray-300 sm:flex-1"
          >
            {enviando ? "Enviando..." : "Enviar postulación"}
          </button>
          <button
            type="button"
            onClick={onCancel}
            disabled={enviando}
            className="w-full rounded-lg border border-border py-3 text-sm font-semibold text-foreground transition-colors hover:bg-gray-50 disabled:cursor-not-allowed sm:flex-1"
          >
            Cancelar
          </button>
        </div>
      </form>
    </>
  );
}
