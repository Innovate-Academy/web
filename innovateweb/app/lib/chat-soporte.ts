import { GoogleError, googleRequest } from "./google-backend";

export interface ChatSoporte {
  id: string;
  fecha: string;
  nombre: string;
  email: string;
  estado: string;
  actualizado: string;
  ultimoMensaje: string;
  mensajes: number;
}

export interface MensajeSoporte {
  fecha: string;
  autor: string;
  autorEmail: string;
  texto: string;
}

export interface RespuestaChatSoporte {
  chat: ChatSoporte;
  messages: MensajeSoporte[];
}

/**
 * Abre una conversación de soporte en vivo y avisa por Gmail a los
 * administradores. El token devuelto solo lo conserva el visitante.
 */
export async function crearChatSoporte(datos: {
  nombre: string;
  email: string;
  mensaje: string;
  panelUrl: string;
}): Promise<{
  chat: ChatSoporte;
  token: string;
  avisoEnviado: boolean;
}> {
  return googleRequest("chatCreate", datos);
}

export async function obtenerChatVisitante(
  id: string,
  token: string
): Promise<RespuestaChatSoporte> {
  return googleRequest("chatVisitorGet", { id, token });
}

export async function enviarMensajeVisitante(
  id: string,
  token: string,
  texto: string
): Promise<{ message: MensajeSoporte; chat: ChatSoporte }> {
  return googleRequest("chatVisitorSend", { id, token, texto });
}

export async function listarChatsSoporte(
  actor: string
): Promise<ChatSoporte[]> {
  const resultado = await googleRequest<{ chats: ChatSoporte[] }>(
    "chatStaffList",
    { actor }
  );

  return resultado.chats ?? [];
}

export async function obtenerChatSoporte(
  actor: string,
  id: string
): Promise<RespuestaChatSoporte> {
  return googleRequest("chatStaffGet", { actor, id });
}

export async function enviarMensajeSoporte(
  actor: string,
  id: string,
  texto: string
): Promise<{ message: MensajeSoporte; chat: ChatSoporte }> {
  return googleRequest("chatStaffSend", { actor, id, texto });
}

export async function cerrarChatSoporte(
  actor: string,
  id: string
): Promise<{ chat: ChatSoporte }> {
  return googleRequest("chatStaffClose", { actor, id });
}

/**
 * Traduce los errores del backend a una respuesta JSON estable para la API.
 */
export function errorSoporte(err: unknown, contexto: string): Response {
  if (err instanceof GoogleError) {
    const status =
      err.code === "NO_CONFIGURADO"
        ? 503
        : err.code === "SIN_CONEXION"
          ? 502
          : 400;

    const mensaje = err.message.toLowerCase().includes("acción desconocida")
      ? "El chat en vivo aún no está activo. El equipo debe publicar la nueva versión de Apps Script."
      : err.message;

    return Response.json({ error: mensaje, code: err.code }, { status });
  }

  console.error(contexto, err);

  return Response.json(
    { error: "No se pudo completar la operación. Inténtalo de nuevo." },
    { status: 502 }
  );
}
