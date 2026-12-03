import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import {
  alcanceProfesor,
  eliminarInscripcion,
  listarInscripciones,
  mensajeError,
  puedeGestionar,
} from "@/app/lib/professor-data";
import { GoogleError } from "@/app/lib/google-backend";

export const dynamic = "force-dynamic";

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

  try {
    const body = (await request.json()) as { id?: unknown };
    id = typeof body.id === "string" ? body.id.trim() : "";
  } catch {
    id = "";
  }

  if (!id) {
    return Response.json({ error: "Falta la inscripción." }, { status: 400 });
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
            "Ese curso no está asignado a tu perfil, así que no puedes eliminarlo.",
          code: "FUERA_DE_ALCANCE",
        },
        { status: 403 }
      );
    }

    if (inscripcion.estado !== "Completado") {
      return Response.json(
        {
          error:
            "Solo puedes eliminar el curso cuando el alumno lo haya completado.",
          code: "NO_COMPLETADO",
        },
        { status: 409 }
      );
    }

    await eliminarInscripcion(user.email, id);

    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof GoogleError) {
      return Response.json(
        { error: mensajeError(err), code: err.code },
        { status: err.code === "NO_CONFIGURADO" ? 503 : 400 }
      );
    }

    console.error("Error al eliminar la inscripción:", err);

    return Response.json({ error: mensajeError(err) }, { status: 502 });
  }
}
