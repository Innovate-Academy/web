import { resolveUserRoles } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }
  const roles = await resolveUserRoles(user.email);
  return Response.json({ user, roles });
}
