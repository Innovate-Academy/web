import { cookies } from "next/headers";
import { ADMIN_COOKIE, requireAdminApi } from "@/app/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST() {
  const denegado = await requireAdminApi();
  if (denegado) return denegado;

  const store = await cookies();
  store.delete(ADMIN_COOKIE);

  return Response.json({ ok: true });
}
