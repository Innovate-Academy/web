import { cache } from "react";
import { isProfesorEmail } from "./professor";
import { esProfesorEnSupabase } from "./professor-data";

/**
 * Decide si un correo tiene acceso de profesor.
 *
 * Se comprueba primero la lista del código/variable de entorno y después la
 * tabla «profesores» de Supabase, para que añadir un profesor con su correo
 * en la base de datos sea suficiente. Si Supabase falla, seguimos permitiendo
 * el acceso a los correos de la lista.
 */
export const esProfesor = cache(async (email: string): Promise<boolean> => {
  const normalizado = String(email ?? "").trim().toLowerCase();

  if (!normalizado) return false;
  if (isProfesorEmail(normalizado)) return true;

  try {
    return await esProfesorEnSupabase(normalizado);
  } catch (err) {
    console.error("No se pudo comprobar el rol de profesor en Supabase:", err);
    return false;
  }
});
