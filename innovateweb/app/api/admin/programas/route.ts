import { requireAdminApi } from "@/app/lib/admin-auth";
import { parseModuloInput } from "@/app/lib/admin-cursos";
import { crearClienteAdmin, respuestaErrorAdmin } from "@/app/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denegado = await requireAdminApi();

  if (denegado) return denegado;

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parseado = parseModuloInput(body);

  if (!parseado.ok) {
    return Response.json({ error: parseado.error }, { status: 400 });
  }

  const datos = body as Record<string, unknown>;
  const cursoId = Number(datos.curso_id);

  if (!Number.isInteger(cursoId) || cursoId <= 0) {
    return Response.json({ error: "Curso no válido." }, { status: 400 });
  }

  try {
    const supabase = crearClienteAdmin();
    const { data, error } = await supabase
      .from("programas")
      .insert({ ...parseado.datos, curso_id: cursoId })
      .select("id")
      .single();

    if (error) throw error;

    return Response.json({ ok: true, id: Number(data.id) }, { status: 201 });
  } catch (err) {
    return respuestaErrorAdmin(err, "Error al crear el módulo:");
  }
}
