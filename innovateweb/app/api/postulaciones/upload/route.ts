import { randomUUID } from "node:crypto";
import { AdminDbError, crearClienteAdmin } from "@/app/lib/supabase-admin";
import {
  nombreAlmacenamiento,
  validarArchivo,
} from "@/app/postula/archivos";
import { limpiarLinea } from "@/app/postula/validacion";

const BUCKET_PORTFOLIO = "postulaciones";
const MAX_BODY_BYTES = 10_000;

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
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

  if (limpiarLinea(body.puesto) !== "Marketing") {
    return Response.json(
      { error: "Solo el área de Marketing puede adjuntar archivos." },
      { status: 400 }
    );
  }

  const archivo = validarArchivo(body.nombre, body.tamano);

  if (!archivo.ok) {
    return Response.json({ error: archivo.error }, { status: 400 });
  }

  try {
    const supabase = crearClienteAdmin();
    const fecha = new Date().toISOString().slice(0, 10);
    const path = `${fecha}/${randomUUID()}/${nombreAlmacenamiento(
      archivo.nombre,
      archivo.extension
    )}`;

    const { data, error } = await supabase.storage
      .from(BUCKET_PORTFOLIO)
      .createSignedUploadUrl(path, { upsert: false });

    if (error || !data?.token) {
      console.error(
        "No se pudo crear la URL firmada de subida:",
        error?.message ?? "respuesta vacía"
      );

      return Response.json(
        {
          error:
            "El almacenamiento de archivos no está disponible. Intenta enviar tu postulación sin archivos o avisa al equipo.",
        },
        { status: 502 }
      );
    }

    return Response.json({
      path,
      token: data.token,
      contentType: archivo.mime,
    });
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
      "Error al preparar la subida de un archivo de postulación:",
      err instanceof Error ? err.message : "error desconocido"
    );

    return Response.json(
      {
        error:
          "No se pudo preparar la subida del archivo. Intenta de nuevo o envía tu postulación sin archivos.",
      },
      { status: 502 }
    );
  }
}
