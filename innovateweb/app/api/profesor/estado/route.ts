import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import {
  alcanceProfesor,
  cambiarEstado,
  listarInscripciones,
  mensajeError,
  puedeGestionar,
} from "@/app/lib/professor-data";
import { GoogleError } from "@/app/lib/google-backend";
import { ESTADOS_ORDEN, anteriorEstado } from "@/app/lib/professor";

export const dynamic = "force-dynamic";

const ESTADOS_PERMITIDOS: string[] = [...ESTADOS_ORDEN];

export async function POST(request: Request) {
  const user = await getSession();

  if (!user) {
    return Response.json(
      { error: "No has iniciado sesión.", code: "NO_SESSION" },
      { status: 401 }
    );
  }

  if (!(await esProfesor(user.email))) {
    return Response.json(
      { error: "No tienes permiso para hacer esto.", code: "NO_AUTORIZADO" },
      { status: 403 }
    );
  }

  let id = "";
  let estado = "";
  let motivo = "";

  try {
    const body = (await request.json()) as {
      id?: unknown;
      estado?: unknown;
      motivo?: unknown;
    };
    id = typeof body.id === "string" ? body.id.trim() : "";
    estado = typeof body.estado === "string" ? body.estado.trim() : "";
    motivo = typeof body.motivo === "string" ? body.motivo.trim() : "";
  } catch {
    id = "";
    estado = "";
    motivo = "";
  }

  if (!id || !ESTADOS_PERMITIDOS.includes(estado)) {
    return Response.json(
      { error: "Datos no válidos para cambiar el estado." },
      { status: 400 }
    );
  }

  if (motivo.length > 300) {
    return Response.json(
      { error: "El motivo no puede superar los 300 caracteres." },
      { status: 400 }
    );
  }

  try {
    const alcance = await alcanceProfesor(user.email);
    const inscripciones = await listarInscripciones(user.email);
    const inscripcion = inscripciones.find((item) => item.id === id);

    if (!inscripcion) {
      return Response.json(
        { error: "No encontramos esta inscripción." },
        { status: 404 }
      );
    }

    if (!puedeGestionar(alcance, inscripcion.slug)) {
      return Response.json(
        {
          error:
            "Ese curso no está asignado a tu perfil, así que no puedes cambiar su estado.",
          code: "FUERA_DE_ALCANCE",
        },
        { status: 403 }
      );
    }

    const retrocede = anteriorEstado(inscripcion.estado) === estado;

    if (retrocede && motivo.length < 4) {
      return Response.json(
        {
          error:
            "Para retroceder un estado escribe el motivo (mínimo 4 caracteres).",
        },
        { status: 400 }
      );
    }

    const resultado = await cambiarEstado(
      user.email,
      id,
      estado,
      retrocede ? motivo : ""
    );

    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    if (err instanceof GoogleError) {
      return Response.json(
        { error: mensajeError(err), code: err.code },
        { status: err.code === "NO_CONFIGURADO" ? 503 : 400 }
      );
    }

    console.error("Error al cambiar el estado de la inscripción:", err);

    return Response.json(
      { error: mensajeError(err) },
      { status: 502 }
    );
  }
}
