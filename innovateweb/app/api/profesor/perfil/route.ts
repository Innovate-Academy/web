import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import {
  PanelError,
  actualizarPerfil,
  mensajeError,
  perfilDelProfesor,
} from "@/app/lib/professor-data";

export const dynamic = "force-dynamic";

const EMAIL_VALIDO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_VALIDA = /^https?:\/\/\S+$/i;

export async function PATCH(request: Request) {
  const user = await getSession();

  if (!user) {
    return Response.json({ error: "No has iniciado sesión." }, { status: 401 });
  }

  if (!(await esProfesor(user.email))) {
    return Response.json(
      { error: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  let id = "";
  let nombre = "";
  let email = "";
  let bio = "";
  let foto = "";

  try {
    const body = (await request.json()) as Record<string, unknown>;
    id = typeof body.id === "string" ? body.id.trim() : "";
    nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
    email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    bio = typeof body.bio === "string" ? body.bio.trim() : "";
    foto = typeof body.foto === "string" ? body.foto.trim() : "";
  } catch {
    return Response.json({ error: "Datos no válidos." }, { status: 400 });
  }

  if (!id) {
    return Response.json(
      { error: "Falta el identificador del perfil." },
      { status: 400 }
    );
  }

  if (nombre.length < 2 || nombre.length > 80) {
    return Response.json(
      { error: "El nombre debe tener entre 2 y 80 caracteres." },
      { status: 400 }
    );
  }

  if (!EMAIL_VALIDO.test(email) || email.length > 160) {
    return Response.json(
      { error: "Escribe un correo válido." },
      { status: 400 }
    );
  }

  if (bio.length > 500) {
    return Response.json(
      { error: "La biografía no puede superar los 500 caracteres." },
      { status: 400 }
    );
  }

  if (foto && !URL_VALIDA.test(foto)) {
    return Response.json(
      { error: "La foto debe ser una URL que empiece por http:// o https://." },
      { status: 400 }
    );
  }

  try {
    const perfil = await perfilDelProfesor(user.email);

    if (!perfil) {
      return Response.json(
        {
          error:
            "Tu cuenta de Google no está vinculada a un registro de la tabla «profesores».",
          code: "SIN_PERFIL",
        },
        { status: 409 }
      );
    }

    if (perfil.id !== id) {
      return Response.json(
        { error: "No puedes editar este perfil.", code: "NO_AUTORIZADO" },
        { status: 403 }
      );
    }

    await actualizarPerfil(user.email, { id, nombre, email, bio, foto });

    return Response.json({ ok: true, email });
  } catch (err) {
    if (err instanceof PanelError) {
      return Response.json(
        { error: err.message, code: err.code },
        { status: err.code === "NO_CONFIGURADO" ? 503 : 400 }
      );
    }

    console.error("Error al actualizar el perfil del profesor:", err);

    return Response.json(
      { error: mensajeError(err) },
      { status: 502 }
    );
  }
}
