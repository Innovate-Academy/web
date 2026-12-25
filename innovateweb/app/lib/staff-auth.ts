import { esProfesor } from "./professor-role";
import { getSession } from "./session";
import type { SessionUser } from "./session";

type ResultadoAutorizacion =
  | { user: SessionUser; error?: never }
  | { user?: never; error: Response };

/**
 * Comprueba que la petición viene de un profesor con sesión iniciada.
 * Devuelve el usuario o una respuesta lista para enviar.
 */
export async function autorizarProfesor(): Promise<ResultadoAutorizacion> {
  const user = await getSession();

  if (!user) {
    return {
      error: Response.json(
        { error: "No has iniciado sesión.", code: "NO_SESSION" },
        { status: 401 }
      ),
    };
  }

  if (!(await esProfesor(user.email))) {
    return {
      error: Response.json(
        { error: "No tienes permiso para hacer esto.", code: "NO_AUTORIZADO" },
        { status: 403 }
      ),
    };
  }

  return { user };
}
