import { requireAdminApi } from "@/app/lib/admin-auth";
import { parseCursoInput } from "@/app/lib/admin-cursos";
import { revalidarChatbotTrasCambio } from "@/app/lib/admin-deploy";
import { crearClienteAdmin, respuestaErrorAdmin } from "@/app/lib/supabase-admin";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function idValido(valor: string): number | null {
  const id = Number(valor);

  return Number.isInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const denegado = await requireAdminApi();

  if (denegado) return denegado;

  const { id: bruto } = await params;
  const id = idValido(bruto);

  if (id === null) {
    return Response.json({ error: "Curso no válido." }, { status: 400 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parseado = parseCursoInput(body);

  if (!parseado.ok) {
    return Response.json({ error: parseado.error }, { status: 400 });
  }

  try {
    const supabase = crearClienteAdmin();
    const { data, error } = await supabase
      .from("cursos")
      .update(parseado.datos)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return Response.json(
        { error: "No encontramos ese curso." },
        { status: 404 }
      );
    }

    revalidarChatbotTrasCambio();

    return Response.json({ ok: true, id: Number(data.id) });
  } catch (err) {
    return respuestaErrorAdmin(err, "Error al actualizar el curso:");
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const denegado = await requireAdminApi();

  if (denegado) return denegado;

  const { id: bruto } = await params;
  const id = idValido(bruto);

  if (id === null) {
    return Response.json({ error: "Curso no válido." }, { status: 400 });
  }

  try {
    const supabase = crearClienteAdmin();
    const { data, error } = await supabase
      .from("cursos")
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return Response.json(
        { error: "No encontramos ese curso." },
        { status: 404 }
      );
    }

    revalidarChatbotTrasCambio();

    return Response.json({ ok: true });
  } catch (err) {
    return respuestaErrorAdmin(err, "Error al eliminar el curso:");
  }
}
