import { getLegalDocMeta } from "@/app/lib/legal";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const doc = getLegalDocMeta(slug);
  if (!doc) {
    return Response.json({ error: "Documento legal no encontrado." }, { status: 404 });
  }
  return Response.json({ document: doc });
}
