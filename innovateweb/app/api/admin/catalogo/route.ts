import { requireAdminApi } from "@/app/lib/admin-auth";
import {
  createAdminCatalogCourse,
  parseAdminCatalogInput,
} from "@/app/lib/admin-dashboard";
import { respuestaErrorAdmin } from "@/app/lib/supabase-admin";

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

  const parsed = parseAdminCatalogInput(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const id = await createAdminCatalogCourse(parsed.value);
    return Response.json({ ok: true, id }, { status: 201 });
  } catch (error) {
    return respuestaErrorAdmin(error, "Error al crear el curso:");
  }
}
