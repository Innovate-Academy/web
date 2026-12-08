import {
  errorSoporte,
  listarChatsSoporte,
} from "@/app/lib/chat-soporte";
import { autorizarProfesor } from "@/app/lib/staff-auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const acceso = await autorizarProfesor();

  if (acceso.error) return acceso.error;

  try {
    const chats = await listarChatsSoporte(acceso.user.email);
    return Response.json({ ok: true, chats });
  } catch (err) {
    return errorSoporte(err, "Error al listar los chats de soporte:");
  }
}
