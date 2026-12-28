import { GoogleError, googleRequest } from "@/app/lib/google-backend";
import { AdminDbError, crearClienteAdmin } from "@/app/lib/supabase-admin";
import { FORMULARIOS } from "@/app/postula/formularios";
import { TIPOS_ARCHIVO_PERMITIDOS } from "@/app/postula/archivos";
import {
  esEmailValido,
  limpiarLinea,
  normalizarUrlSegura,
  validarFormulario,
  type RespuestaFormateada,
} from "@/app/postula/validacion";

const PUESTOS_VALIDOS = [
  "Administrador",
  "Marketing",
  "Profesor",
  "Staff",
  "Gestor",
];

const BUCKET_PORTFOLIO = "postulaciones";
const MAX_ARCHIVOS = 5;
const MAX_BODY_BYTES = 300_000;
const URL_FIRMA_SEGUNDOS = 60 * 60 * 24 * 30;
const ARCHIVO_PATH_RE =
  /^\d{4}-\d{2}-\d{2}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[A-Za-z0-9_-]+\.(jpg|jpeg|png|webp|gif|pdf|doc|docx|ppt|pptx|xls|xlsx|txt|csv|md|psd|ai|fig|mp4|mov|webm|mp3|wav)$/i;

type ArchivoEntrada = {
  nombre?: unknown;
  path?: unknown;
};

type PostulacionBody = {
  nombre?: unknown;
  email?: unknown;
  puesto?: unknown;
  respuestas?: unknown;
  archivos?: unknown;
};

type ArchivoAdjunto = {
  nombre: string;
  url: string;
};

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function obtenerNombreArchivo(path: string, nombre: unknown): string | null {
  const extension = path.split(".").pop()?.toLowerCase() ?? "";

  if (!TIPOS_ARCHIVO_PERMITIDOS[extension]) return null;
  if (typeof nombre !== "string") return null;

  const nombreLimpio = limpiarLinea(nombre);

  if (!nombreLimpio || nombreLimpio.length > 255) return null;
  if (/[\\/\u0000-\u001F\u007F]/.test(nombreLimpio)) return null;
  if (nombreLimpio.includes("..") || nombreLimpio.startsWith(".")) return null;

  const extensionNombre =
    nombreLimpio.lastIndexOf(".") > 0
      ? nombreLimpio.slice(nombreLimpio.lastIndexOf(".") + 1).toLowerCase()
      : "";

  if (!TIPOS_ARCHIVO_PERMITIDOS[extensionNombre]) return null;

  return nombreLimpio;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");

  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return Response.json({ error: "Solicitud inválida." }, { status: 413 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  if (!esObjeto(body)) {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const datos = body as PostulacionBody;

  if (
    datos.respuestas !== undefined &&
    datos.respuestas !== null &&
    !esObjeto(datos.respuestas)
  ) {
    return Response.json(
      { error: "Las respuestas de la postulación no son válidas." },
      { status: 400 }
    );
  }

  const respuestasEntrada = esObjeto(datos.respuestas)
    ? datos.respuestas
    : {};
  const puesto = limpiarLinea(datos.puesto);

  if (!PUESTOS_VALIDOS.includes(puesto)) {
    return Response.json(
      { error: "El área de postulación no es válida." },
      { status: 400 }
    );
  }

  const formulario = FORMULARIOS[puesto];
  let nombre = "";
  let email = "";
  let respuestasFormateadas: RespuestaFormateada[] = [];

  if (formulario) {
    const resultado = validarFormulario(formulario, respuestasEntrada, puesto);

    if (!resultado.ok) {
      return Response.json({ error: resultado.error }, { status: 400 });
    }

    nombre = resultado.nombre;
    email = resultado.email;
    respuestasFormateadas = resultado.formateadas;
  } else {
    nombre = limpiarLinea(datos.nombre);
    email = limpiarLinea(datos.email).toLowerCase();
  }

  if (!nombre || !email) {
    return Response.json(
      { error: "Faltan campos requeridos." },
      { status: 400 }
    );
  }

  if (nombre.length > 120) {
    return Response.json(
      { error: "El nombre es demasiado largo." },
      { status: 400 }
    );
  }

  if (!esEmailValido(email)) {
    return Response.json(
      { error: "El correo no es válido." },
      { status: 400 }
    );
  }

  const archivosRaw = datos.archivos ?? [];

  if (!Array.isArray(archivosRaw)) {
    return Response.json(
      { error: "Los archivos no son válidos." },
      { status: 400 }
    );
  }

  if (archivosRaw.length > 0 && !formulario?.archivos) {
    return Response.json(
      { error: "Este puesto no admite archivos adjuntos." },
      { status: 400 }
    );
  }

  const maxArchivos = formulario?.archivos?.maxArchivos ?? MAX_ARCHIVOS;

  if (archivosRaw.length > maxArchivos) {
    return Response.json(
      { error: `Puedes adjuntar como máximo ${maxArchivos} archivos.` },
      { status: 400 }
    );
  }

  const archivosAdjuntos: ArchivoAdjunto[] = [];
  const pathsVistos = new Set<string>();

  if (archivosRaw.length > 0) {
    const archivos = archivosRaw as ArchivoEntrada[];
    const archivosValidados: { path: string; nombre: string }[] = [];

    for (const archivo of archivos) {
      if (!esObjeto(archivo)) {
        return Response.json(
          { error: "Uno de los archivos no es válido." },
          { status: 400 }
        );
      }

      const path = typeof archivo.path === "string" ? archivo.path.trim() : "";

      if (!ARCHIVO_PATH_RE.test(path) || pathsVistos.has(path)) {
        return Response.json(
          { error: "Uno de los archivos no es válido." },
          { status: 400 }
        );
      }

      const nombreArchivo = obtenerNombreArchivo(path, archivo.nombre);

      if (!nombreArchivo) {
        return Response.json(
          { error: "Uno de los archivos no es válido." },
          { status: 400 }
        );
      }

      pathsVistos.add(path);
      archivosValidados.push({ path, nombre: nombreArchivo });
    }

    try {
      const supabase = crearClienteAdmin();

      for (const archivo of archivosValidados) {
        const { data, error } = await supabase.storage
          .from(BUCKET_PORTFOLIO)
          .createSignedUrl(archivo.path, URL_FIRMA_SEGUNDOS);

        if (error || !data?.signedUrl) {
          throw error ?? new Error("No se pudo firmar el archivo.");
        }

        const urlSegura = normalizarUrlSegura(data.signedUrl);

        if (!urlSegura) {
          throw new Error("La URL firmada del archivo no es válida.");
        }

        archivosAdjuntos.push({
          nombre: archivo.nombre,
          url: urlSegura,
        });
      }
    } catch (err) {
      if (err instanceof AdminDbError && err.code === "NO_CONFIGURADO") {
        return Response.json(
          {
            error:
              "El almacenamiento de archivos todavía no está configurado. Avisa al equipo.",
          },
          { status: 503 }
        );
      }

      console.error(
        "No se pudieron preparar los archivos de la postulación:",
        err instanceof Error ? err.message : "error desconocido"
      );

      return Response.json(
        {
          error:
            "No se pudieron preparar los archivos adjuntos. Intenta de nuevo o envía la postulación sin archivos.",
        },
        { status: 502 }
      );
    }
  }

  try {
    await googleRequest("apply", {
      nombre,
      email,
      puesto,
      respuestas: respuestasFormateadas,
      archivos: archivosAdjuntos,
    });

    return Response.json({ success: true });
  } catch (err) {
    if (err instanceof GoogleError && err.code === "NO_CONFIGURADO") {
      return Response.json(
        {
          error:
            "Las postulaciones todavía no están conectadas a Gmail. Avisa al equipo.",
        },
        { status: 503 }
      );
    }

    console.error(
      "Error al enviar postulación por Gmail:",
      err instanceof Error ? err.message : "error desconocido"
    );

    return Response.json(
      {
        error: "No se pudo enviar la postulación. Intenta de nuevo.",
      },
      { status: 502 }
    );
  }
}
