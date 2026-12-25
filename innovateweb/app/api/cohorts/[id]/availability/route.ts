import { getCohortAvailability } from "@/app/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const data = await getCohortAvailability(id);
  if (!data) {
    return Response.json({ error: "Cohorte no encontrada." }, { status: 404 });
  }
  return Response.json(data);
}
