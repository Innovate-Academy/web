import { crearClienteAdmin } from "./supabase-admin";
import { normalizarCursoAdmin, normalizarModuloAdmin } from "./admin-cursos";
import type {
  CursoAdmin,
  ModuloAdmin,
  ProfesorOpcion,
} from "./admin-cursos";

export async function listarCursosAdmin(): Promise<CursoAdmin[]> {
  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("cursos")
    .select("*")
    .order("orden", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((fila) =>
    normalizarCursoAdmin(fila as Record<string, unknown>)
  );
}

export async function obtenerCursoAdmin(
  id: number
): Promise<CursoAdmin | null> {
  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("cursos")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return normalizarCursoAdmin(data as Record<string, unknown>);
}

export async function listarProgramaAdmin(
  cursoId: number
): Promise<ModuloAdmin[]> {
  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("programas")
    .select("*")
    .eq("curso_id", cursoId)
    .order("mes", { ascending: true })
    .order("orden", { ascending: true });

  if (error) throw error;

  return (data ?? []).map((fila) =>
    normalizarModuloAdmin(fila as Record<string, unknown>)
  );
}

export async function listarProfesoresOpciones(): Promise<ProfesorOpcion[]> {
  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("profesores")
    .select("id, nombre, email")
    .order("nombre", { ascending: true });

  if (error) return [];

  return (data ?? []).map((fila) => ({
    id: String(fila.id),
    nombre: String(fila.nombre ?? "").trim(),
    email: fila.email ? String(fila.email) : null,
  }));
}
