import {
  cerrarChatSoporte,
  errorSoporte,
} from "@/app/lib/chat-soporte";
import { autorizarProfesor } from "@/app/lib/staff-auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, { params }: RouteParams) {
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
    const resultado = await cerrarChatSoporte(acceso.user.email, id);
    return Response.json({ ok: true, ...resultado });
  } catch (err) {
    return errorSoporte(err, "Error al cerrar el chat de soporte:");
  }
}
