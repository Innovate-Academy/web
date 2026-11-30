import { getSession } from "@/app/lib/session";
import { GoogleError, googleRequest } from "@/app/lib/google-backend";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getSession();

  if (!user) {
    return Response.json(
      { error: "No has iniciado sesión.", code: "NO_SESSION" },
      { status: 401 }
    );
  }

  let id = "";

  try {
    const body = (await request.json()) as { id?: unknown };
    id = typeof body.id === "string" ? body.id.trim() : "";
  } catch {
    id = "";
  }

  if (!id) {
    return Response.json(
      { error: "Falta el curso que quieres eliminar." },
      { status: 400 }
    );
  }

  try {
    await googleRequest("remove", { id, email: user.email });

    return Response.json({ ok: true });
  } catch (err) {
    if (err instanceof GoogleError) {
      return Response.json(
        { error: err.message, code: err.code },
        { status: err.code === "NO_CONFIGURADO" ? 503 : 400 }
      );
    }

    console.error("Error al eliminar curso:", err);

    return Response.json(
      { error: "No se pudo eliminar el curso." },
      { status: 502 }
    );
  }
}
