import { createClient } from "@supabase/supabase-js";
import { GoogleError, googleRequest } from "./google-backend";
import type { GoogleEnrollment } from "./google-backend";
import type { CursoSupabase, HistorialItem, Profesor } from "./professor";

function supabasePublico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Supabase no está configurado.");
  }

  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function listarInscripciones(
  actor: string
): Promise<GoogleEnrollment[]> {
  const resultado = await googleRequest<{ enrollments: GoogleEnrollment[] }>(
    "professorList",
    { actor }
  );

  return (resultado.enrollments ?? []).map((item) => ({
    ...item,
    estado: String(item.estado ?? "").trim(),
  }));
}

export async function cambiarEstado(
  actor: string,
  id: string,
  estado: string
): Promise<{ estado: string; anterior?: string; sinCambios?: boolean }> {
  return googleRequest("professorSetStatus", { actor, id, estado });
}

export async function listarHistorial(
  actor: string,
  id?: string,
  limit = 50
): Promise<HistorialItem[]> {
  const resultado = await googleRequest<{ history: HistorialItem[] }>(
    "professorHistory",
    { actor, id: id ?? "", limit }
  );

  return resultado.history ?? [];
}

export async function esProfesorEnSupabase(email: string): Promise<boolean> {
  const normalizado = String(email ?? "").trim().toLowerCase();

  if (!normalizado) return false;

  const supabase = supabasePublico();

  const { data, error } = await supabase
    .from("profesores")
    .select("id")
    .ilike("email", normalizado)
    .limit(1);

  if (error) {
    throw new Error("No se pudo comprobar el acceso de profesor.");
  }

  return (data ?? []).length > 0;
}

export async function listarProfesores(): Promise<Profesor[]> {
  const supabase = supabasePublico();

  const { data, error } = await supabase
    .from("profesores")
    .select("*")
    .order("nombre", { ascending: true });

  if (error) {
    throw new Error("No se pudieron cargar los profesores.");
  }

  return (data ?? []) as Profesor[];
}

export async function listarCursos(): Promise<CursoSupabase[]> {
  const supabase = supabasePublico();

  const { data, error } = await supabase
    .from("cursos")
    .select("id, slug, nombre, profe_id, estado, orden")
    .order("orden", { ascending: true });

  if (error) {
    throw new Error("No se pudieron cargar los cursos.");
  }

  return (data ?? []) as CursoSupabase[];
}

export function mensajeError(err: unknown): string {
  if (err instanceof GoogleError) {
    if (err.message.toLowerCase().includes("acción desconocida")) {
      return "El backend de Google todavía no tiene las acciones del panel. Publica la nueva versión en Apps Script y vuelve a intentarlo.";
    }

    if (err.code === "NO_CONFIGURADO") {
      return "El backend de Google no está configurado.";
    }

    return err.message;
  }

  if (err instanceof Error) return err.message;

  return "No se pudieron cargar los datos.";
}
