import { createClient } from "@supabase/supabase-js";
import { GoogleError, googleRequest } from "./google-backend";
import type { GoogleEnrollment } from "./google-backend";
import type { CursoSupabase, HistorialItem, Nota, Profesor } from "./professor";

/**
 * Error del panel con un código legible por la interfaz.
 */export class PanelError extends Error {
  code: string;

  constructor(message: string, code = "ERROR") {
    super(message);
    this.name = "PanelError";
    this.code = code;
  }
}

function supabasePublico() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new PanelError("Supabase no está configurado.", "NO_CONFIGURADO");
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
  estado: string,
  motivo?: string
): Promise<{
  estado: string;
  anterior?: string;
  sinCambios?: boolean;
  retroceso?: boolean;
}> {
  return googleRequest("professorSetStatus", {
    actor,
    id,
    estado,
    motivo: motivo ?? "",
  });
}

export async function eliminarInscripcion(
  actor: string,
  id: string
): Promise<void> {
  await googleRequest("professorRemove", { actor, id });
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

export async function listarNotas(
  actor: string,
  id: string
): Promise<Nota[]> {
  const resultado = await googleRequest<{ notes: Nota[] }>(
    "professorNoteList",
    { actor, id }
  );

  return resultado.notes ?? [];
}

export async function agregarNota(
  actor: string,
  id: string,
  nota: string
): Promise<Nota> {
  const resultado = await googleRequest<{ note: Nota }>("professorAddNote", {
    actor,
    id,
    nota,
  });

  return resultado.note;
}

export interface AlcanceProfesor {
  slugs: string[];
  nombres: string[];
  restringido: boolean;
}

/**
 * Cursos que puede gestionar un profesor según la tabla «profesores».
 * Si no tiene cursos asignados no se restringe (puede ayudar a cualquier
 * alumno), pero la interfaz avisa de que falta la asignación.
 */
export async function alcanceProfesor(
  email: string
): Promise<AlcanceProfesor> {
  const normalizado = String(email ?? "").trim().toLowerCase();
  const vacio: AlcanceProfesor = { slugs: [], nombres: [], restringido: false };

  if (!normalizado) return vacio;

  const supabase = supabasePublico();

  const { data: filas, error: errorProfesores } = await supabase
    .from("profesores")
    .select("id")
    .ilike("email", normalizado);

  if (errorProfesores) {
    throw new PanelError("No se pudieron cargar tus cursos.", "ERROR");
  }

  const ids = (filas ?? []).map((fila) => fila.id);

  if (ids.length === 0) return vacio;

  const { data: cursos, error: errorCursos } = await supabase
    .from("cursos")
    .select("slug, nombre")
    .in("profe_id", ids)
    .order("orden", { ascending: true });

  if (errorCursos) {
    throw new PanelError("No se pudieron cargar tus cursos.", "ERROR");
  }

  const slugs = Array.from(
    new Set((cursos ?? []).map((curso) => String(curso.slug).trim()))
  ).filter(Boolean);
  const nombres = (cursos ?? []).map((curso) => curso.nombre);

  return { slugs, nombres, restringido: slugs.length > 0 };
}

export function filtrarPorAlcance<T extends { slug: string }>(
  items: T[],
  alcance: AlcanceProfesor
): T[] {
  if (!alcance.restringido) return items;

  return items.filter((item) => alcance.slugs.includes(item.slug));
}

export function puedeGestionar(
  alcance: AlcanceProfesor,
  slug: string
): boolean {
  return !alcance.restringido || alcance.slugs.includes(slug);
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
    throw new PanelError("No se pudo comprobar el acceso de profesor.", "ERROR");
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
    throw new PanelError("No se pudieron cargar los profesores.", "ERROR");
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
    throw new PanelError("No se pudieron cargar los cursos.", "ERROR");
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

  if (err instanceof PanelError) return err.message;
  if (err instanceof Error) return err.message;

  return "No se pudieron cargar los datos.";
}
