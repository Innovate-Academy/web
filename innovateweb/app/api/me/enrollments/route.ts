import { getStudentEnrollments } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }
  const enrollments = await getStudentEnrollments(user.email);
  return Response.json({ enrollments });
}
