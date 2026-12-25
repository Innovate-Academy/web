import { getCatalogWithCohorts } from "@/app/lib/repository";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalog = await getCatalogWithCohorts();
  return Response.json(catalog);
}
