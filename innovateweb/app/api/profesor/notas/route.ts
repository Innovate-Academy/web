import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import {
  agregarNota,
  alcanceProfesor,
  listarInscripciones,
  mensajeError,
  puedeGestionar,
} from "@/app/lib/professor-data";
import { GoogleError } from "@/app/lib/google-backend";

export const dynamic = "force-dynamic";

interface Autorizacion {
  respuesta: Response | null;
  email: string;
}

async function autorizar(id: string): Promise<Autorizacion> {
  const user = await getSession();

  if (!user) {
    return {
      respuesta: Response.json(
        { error: "No has iniciado sesión.", code: "NO_SESSION" },
        { status: 401 }
      ),
      email: "",
    };
  }

  if (!(await esProfesor(user.email))) {
    return {
      respuesta: Response.json(
        { error: "No tienes permiso para hacer esto.", code: "NO_AUTORIZADO" },
        { status: 403 }
      ),
      email: "",
    };
  }

  const alcance = await alcanceProfesor(user.email);
  const inscripciones = await listarInscripciones(user.email);
  const inscripcion = inscripciones.find((item) => item.id === id);

  if (!inscripcion) {
    return {
      respuesta: Response.json(
        { error: "No encontramos esta inscripción." },
        { status: 404 }
      ),
      email: "",
    };
  }

  if (!puedeGestionar(alcance, inscripcion.slug)) {
    return {
      respuesta: Response.json(
        {
          error:
            "Ese curso no está asignado a tu perfil, así que no puedes gestionar sus notas.",
          code: "FUERA_DE_ALCANCE",
        },
        { status: 403 }
      ),
      email: "",
    };
  }

  return { respuesta: null, email: user.email };
}

function errorBackend(err: unknown): Response {
  if (err instanceof GoogleError) {
    return Response.json(
      { error: mensajeError(err), code: err.code },
      { status: err.code === "NO_CONFIGURADO" ? 503 : 400 }
    );
  }

  return Response.json({ error: mensajeError(err) }, { status: 502 });
}

export async function POST(request: Request) {
  let id = "";
  let nota = "";

  try {
    const body = (await request.json()) as { id?: unknown; nota?: unknown };
    id = typeof body.id === "string" ? body.id.trim() : "";
    nota = typeof body.nota === "string" ? body.nota.trim() : "";
  } catch {
    id = "";
    nota = "";
  }

  if (!id || nota.length < 3) {
    return Response.json(
      { error: "Escribe una nota de al menos 3 caracteres." },
      { status: 400 }
    );
  }

  if (nota.length > 1000) {
    return Response.json(
      { error: "La nota no puede superar los 1000 caracteres." },
      { status: 400 }
    );
  }

  try {
    const { respuesta, email } = await autorizar(id);

    if (respuesta) return respuesta;

    const creada = await agregarNota(email, id, nota);

    return Response.json({ ok: true, nota: creada });
  } catch (err) {
    return errorBackend(err);
  }
}
