import cursos from "./data/cursos.json";
import general from "./data/general.json";
import matricula from "./data/matricula.json";
import soporte from "./data/soporte.json";
import type { ChatEntry, ChatKnowledgeFile } from "./types";

const ARCHIVOS = [general, cursos, matricula, soporte] as ChatKnowledgeFile[];

/**
 * Base de conocimiento del chatbot. Todo el contenido vive en los JSON de
 * `app/lib/chatbot/data` para poder revisarlo y ampliarlo sin tocar código.
 */
export const CHATBOT_ENTRIES: ChatEntry[] = ARCHIVOS.flatMap(
  (archivo) => archivo.entradas
);

export const CHATBOT_VERSION = ARCHIVOS[0]?.version ?? "1.0";
export const CHATBOT_ACTUALIZADO = ARCHIVOS[0]?.actualizado ?? "";
