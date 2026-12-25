import {
  enviarMensajeSoporte,
  errorSoporte,
  obtenerChatSoporte,
} from "@/app/lib/chat-soporte";
import { autorizarProfesor } from "@/app/lib/staff-auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const acceso = await autorizarProfesor();

  if (acceso.error) return acceso.error;

  const { id } = await params;

  if (!id) {
    return Response.json(
      { error: "Falta la conversación." },
      { status: 400 }
    );
  }

  try {
    const resultado = await obtenerChatSoporte(acceso.user.email, id);
    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al leer el chat de soporte:");
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  const acceso = await autorizarProfesor();

  if (acceso.error) return acceso.error;

  const { id } = await params;

  let texto = "";

  try {
    const body = (await request.json()) as { texto?: unknown };
    texto = typeof body.texto === "string" ? body.texto.trim() : "";
  } catch {
    return Response.json(
      { error: "Solicitud inválida." },
      { status: 400 }
    );
  }

  if (!id) {
    return Response.json(
      { error: "Falta la conversación." },
      { status: 400 }
    );
  }

  if (!texto || texto.length > 2000) {
    return Response.json(
      { error: "El mensaje debe tener entre 1 y 2000 caracteres." },
      { status: 400 }
    );
  }

  try {
    const resultado = await enviarMensajeSoporte(
      acceso.user.email,
      id,
      texto
    );

    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al enviar el mensaje del equipo:");
  }
}
