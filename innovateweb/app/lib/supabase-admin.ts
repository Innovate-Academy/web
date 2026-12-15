import { createClient } from "@supabase/supabase-js";

export class AdminDbError extends Error {
  code: string;

  constructor(message: string, code = "ERROR") {
    super(message);
    this.name = "AdminDbError";
    this.code = code;
  }
}

/**
 * Cliente Supabase con la clave de servicio. Solo se usa en el servidor:
 * el back office necesita saltarse las políticas RLS para escribir cursos.
 */
export function crearClienteAdmin() {
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL ??
    "https://eorctlkxihvxynooadfg.supabase.co";
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();

  if (!key) {
    throw new AdminDbError(
      "Falta configurar SUPABASE_SERVICE_ROLE_KEY en Vercel para que el back office pueda guardar cambios.",
      "NO_CONFIGURADO"
    );
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

interface ErrorSupabase {
  code?: string;
  message?: string;
  details?: string;
}

export function mensajeErrorAdmin(err: unknown): string {
  if (err instanceof AdminDbError) return err.message;

  if (err && typeof err === "object") {
    const detalle = err as ErrorSupabase;

    if (detalle.code === "23505") {
      return "Ya existe un curso con ese slug. Cambia el slug y vuelve a intentarlo.";
    }

    if (detalle.code === "23503") {
      return "El profesor seleccionado no existe o el curso tiene datos relacionados.";
    }

    if (detalle.code === "PGRST116") {
      return "No encontramos ese registro. Puede que ya se haya eliminado.";
    }

    if (detalle.message) {
      if (detalle.message.toLowerCase().includes("row-level security")) {
        return "Supabase bloqueó la escritura. Revisa que SUPABASE_SERVICE_ROLE_KEY esté configurada en Vercel.";
      }

      return detalle.message;
    }
  }

  if (err instanceof Error) return err.message;

  return "No se pudo completar la operación.";
}

export function respuestaErrorAdmin(
  err: unknown,
  contexto = "No se pudo completar la operación."
): Response {
  const mensaje = mensajeErrorAdmin(err);
  const noConfigurado =
    err instanceof AdminDbError && err.code === "NO_CONFIGURADO";

  console.error(`${contexto} ${mensaje}`);

  return Response.json(
    { error: mensaje },
    { status: noConfigurado ? 503 : 502 }
  );
}
