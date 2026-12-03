import { resolveUserRoles } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return Response.json({ user: null, role: null, roles: [] });
  }

  const roles = await resolveUserRoles(user.email);
  const role = roles.includes("profesor") ? "profesor" : roles[0] ?? "alumno";

  return Response.json({
    user,
    role,
    roles,
    profesor: roles.includes("profesor") ? { nombre: user.name } : null,
  });
}