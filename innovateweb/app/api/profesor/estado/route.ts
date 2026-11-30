import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import { cambiarEstado, mensajeError } from "@/app/lib/professor-data";
import { GoogleError } from "@/app/lib/google-backend";

export const dynamic = "force-dynamic";

const ESTADOS_PERMITIDOS = ["Cursando", "Completado"];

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

  try {
    const body = (await request.json()) as { id?: unknown; estado?: unknown };
    id = typeof body.id === "string" ? body.id.trim() : "";
    estado = typeof body.estado === "string" ? body.estado.trim() : "";
  } catch {
    id = "";
    estado = "";
  }

  if (!id || !ESTADOS_PERMITIDOS.includes(estado)) {
    return Response.json(
      { error: "Datos no válidos para cambiar el estado." },
      { status: 400 }
    );
  }

  try {
    const resultado = await cambiarEstado(user.email, id, estado);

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
      { error: "No se pudo actualizar el estado." },
      { status: 502 }
    );
  }
}
