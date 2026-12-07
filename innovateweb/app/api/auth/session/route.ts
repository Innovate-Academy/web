import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return Response.json({ user: null, role: null });
  }

  const role = (await esProfesor(user.email)) ? "profesor" : "alumno";

  return Response.json({
    user,
    role,
    profesor: role === "profesor" ? { nombre: user.name } : null,
  });
}
