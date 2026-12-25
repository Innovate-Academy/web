import { getCourseBySlug } from "@/app/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const detail = await getCourseBySlug(slug);
  if (!detail) {
    return Response.json({ error: "Curso no encontrado." }, { status: 404 });
  }
  return Response.json(detail);
}
