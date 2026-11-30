import { getSession } from "@/app/lib/session";
import { isProfesorEmail } from "@/app/lib/professor";

export async function GET() {
  const user = await getSession();

  if (!user) {
    return Response.json({ user: null, role: null });
  }

  const role = isProfesorEmail(user.email) ? "profesor" : "alumno";

  return Response.json({
    user,
    role,
    profesor: role === "profesor" ? { nombre: user.name } : null,
  });
}
