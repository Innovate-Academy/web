import { requireAdminApi } from "@/app/lib/admin-auth";
import {
  archiveAdminCatalogCourse,
  parseAdminCatalogInput,
  updateAdminCatalogCourse,
} from "@/app/lib/admin-dashboard";
import { respuestaErrorAdmin } from "@/app/lib/supabase-admin";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function parseId(value: string): number | null {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const denegado = await requireAdminApi();
  if (denegado) return denegado;

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return Response.json({ error: "Curso no válido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = parseAdminCatalogInput(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    await updateAdminCatalogCourse(id, parsed.value);
    return Response.json({ ok: true, id });
  } catch (error) {
    return respuestaErrorAdmin(error, "Error al actualizar el curso:");
  }
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const denegado = await requireAdminApi();
  if (denegado) return denegado;

  const { id: rawId } = await params;
  const id = parseId(rawId);
  if (id === null) {
    return Response.json({ error: "Curso no válido." }, { status: 400 });
  }

  try {
    await archiveAdminCatalogCourse(id);
    return Response.json({ ok: true, id });
  } catch (error) {
    return respuestaErrorAdmin(error, "Error al archivar el curso:");
  }
}
