import {
  enviarMensajeVisitante,
  errorSoporte,
  obtenerChatVisitante,
} from "@/app/lib/chat-soporte";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const token = new URL(request.url).searchParams.get("token") ?? "";

  if (!id || !token) {
    return Response.json(
      { error: "Falta el enlace de la conversación." },
      { status: 400 }
    );
  }

  try {
    const resultado = await obtenerChatVisitante(id, token);
    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al leer el chat de soporte:");
  }
}

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;

  let token = "";
  let texto = "";

  try {
    const body = (await request.json()) as {
      token?: unknown;
      texto?: unknown;
    };

    token = typeof body.token === "string" ? body.token.trim() : "";
    texto = typeof body.texto === "string" ? body.texto.trim() : "";
  } catch {
    return Response.json(
      { error: "Solicitud inválida." },
      { status: 400 }
    );
  }

  if (!id || !token) {
    return Response.json(
      { error: "Falta el enlace de la conversación." },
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
    const resultado = await enviarMensajeVisitante(id, token, texto);
    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al enviar el mensaje del visitante:");
  }
}
