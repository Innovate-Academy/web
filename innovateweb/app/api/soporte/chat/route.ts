import { crearChatSoporte, errorSoporte } from "@/app/lib/chat-soporte";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let nombre = "";
  let email = "";
  let mensaje = "";

  try {
    const body = (await request.json()) as {
      nombre?: unknown;
      email?: unknown;
      mensaje?: unknown;
    };

    nombre = typeof body.nombre === "string" ? body.nombre.trim() : "";
    email = typeof body.email === "string" ? body.email.trim() : "";
    mensaje = typeof body.mensaje === "string" ? body.mensaje.trim() : "";
  } catch {
    return Response.json(
      { error: "Solicitud inválida." },
      { status: 400 }
    );
  }

  if (!nombre || !email || !mensaje) {
    return Response.json(
      { error: "Faltan tu nombre, tu correo o el mensaje." },
      { status: 400 }
    );
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json(
      { error: "El correo no es válido." },
      { status: 400 }
    );
  }

  if (nombre.length > 80) {
    return Response.json(
      { error: "El nombre no puede superar los 80 caracteres." },
      { status: 400 }
    );
  }

  if (mensaje.length < 5 || mensaje.length > 2000) {
    return Response.json(
      { error: "El mensaje debe tener entre 5 y 2000 caracteres." },
      { status: 400 }
    );
  }

  const base = (
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin
  ).replace(/\/+$/, "");

  try {
    const resultado = await crearChatSoporte({
      nombre,
      email,
      mensaje,
      panelUrl: `${base}/dashboard/profesor/soporte`,
    });

    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al abrir el chat de soporte:");
  }
}
