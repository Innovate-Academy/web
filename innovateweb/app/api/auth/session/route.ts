import { resolveUserRoles } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import { isAdminAuthenticated } from "@/app/lib/admin-auth";

export async function GET() {
  const [user, admin] = await Promise.all([
    getSession(),
    isAdminAuthenticated(),
  ]);

  if (!user) {
    return Response.json({ user: null, role: null, roles: [], admin });
  }

  const roles = await resolveUserRoles(user.email);
  const role = roles.includes("profesor") ? "profesor" : roles[0] ?? "alumno";

  return Response.json({
    user,
    admin,
    role,
    roles,
    profesor: roles.includes("profesor") ? { nombre: user.name } : null,
  });
}