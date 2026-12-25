import {
  getStudentEnrollments,
  postCohortChannelMessage,
} from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const rows = await getStudentEnrollments(user.email);
  const found = rows.find(
    (r) => r.enrollment.id === id && r.enrollment.status === "ACTIVA"
  );

  if (!found) {
    return Response.json(
      { error: "Solo los alumnos con matrícula activa pueden escribir en este canal." },
      { status: 403 }
    );
  }

  let bodyText = "";
  try {
    const body = (await request.json()) as { body?: string };
    bodyText = String(body.body ?? "").trim();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  if (!bodyText || bodyText.length > 1000) {
    return Response.json(
      { error: "El mensaje debe tener entre 1 y 1000 caracteres." },
      { status: 400 }
    );
  }

  const message = await postCohortChannelMessage({
    cohortId: found.cohort.id,
    authorEmail: user.email,
    authorName: user.name,
    authorRole: "alumno",
    body: bodyText,
  });

  return Response.json({ message }, { status: 201 });
}
