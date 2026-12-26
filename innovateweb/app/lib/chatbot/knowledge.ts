import cursos from "./data/cursos.json";
import general from "./data/general.json";
import legal from "./data/legal.json";
import matricula from "./data/matricula.json";
import soporte from "./data/soporte.json";
import type { ChatEntry, ChatKnowledgeFile } from "./types";

const ARCHIVOS = [general, cursos, matricula, soporte, legal] as ChatKnowledgeFile[];

/**
 * Base de conocimiento del chatbot. Las preguntas generales, de matrícula y de
 * soporte viven en `app/lib/chatbot/data`. `cursos.json` y `legal.json` se
 * generan desde `app/lib/seed-catalog.json` y `app/lib/legal-info.json` con
 * `pnpm chatbot:build`; sus fuentes editables están en `sources/`.
 */
export const CHATBOT_ENTRIES: ChatEntry[] = ARCHIVOS.flatMap(
  (archivo) => archivo.entradas
);

export const CHATBOT_VERSION =
  ARCHIVOS.map((archivo) => archivo.version).sort().at(-1) ?? "1.0";
export const CHATBOT_ACTUALIZADO =
  ARCHIVOS.map((archivo) => archivo.actualizado).sort().at(-1) ?? "";
