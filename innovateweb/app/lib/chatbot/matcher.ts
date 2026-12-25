import { CHATBOT_POPULARES } from "./config";
import type { ChatEntry } from "./types";

const STOPWORDS = new Set([
  "a", "al", "algo", "algun", "alguna", "algunas", "alguno", "algunos",
  "aquel", "aquella", "aquellas", "aquellos", "asi", "bastante", "bien",
  "cada", "como", "con", "contra", "cual", "cuales", "cuando", "cuanto",
  "cuanta", "cuantos", "cuantas", "de", "del", "desde", "donde", "dos",
  "el", "ella", "ellas", "ellos", "en", "entre", "era", "eres", "es", "esa",
  "ese", "eso", "esos", "esas", "esta", "estan", "estas", "este", "esto",
  "estos", "estoy", "fue", "gracias", "ha", "han", "has", "hasta", "hay",
  "hacer", "hacen", "informacion", "duda", "tema", "cosa", "necesito",
  "necesita", "necesitan", "saber",
  "la", "las", "le", "les", "lo", "los", "mas", "me", "mi", "mis", "mucho",
  "muy", "no", "nos", "nosotros", "o", "os", "otra", "otro", "para", "pero",
  "poco", "por", "porque", "puedo", "puede", "pueden", "que", "quien",
  "quienes", "quiero", "se", "ser", "si", "sin", "sobre", "solo", "son",
  "su", "sus", "tambien", "te", "tengo", "tener", "tiene", "tienen", "todo",
  "todos", "tu", "tus", "un", "una", "unas", "uno", "unos", "usted",
  "ustedes", "va", "van", "vamos", "vosotros", "y", "ya", "yo",
]);

const ACENTOS = /[\u0300-\u036f]/g;

/** Palabras demasiado genéricas para decidir por sí solas una respuesta. */
const GENERICAS = new Set([
  "curso",
  "cursos",
  "necesito",
  "quiero",
  "tengo",
  "hacer",
  "hacen",
  "saber",
  "informacion",
  "duda",
  "tema",
  "cosa",
  "algo",
]);

export function normalizar(texto: string): string {
  return String(texto ?? "")
    .toLowerCase()
    .replace(/c\+\+/g, " cpp ")
    .replace(/c#/g, " csharp ")
    .normalize("NFD")
    .replace(ACENTOS, "")
    .replace(/[^a-z0-9ñ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function raiz(token: string): string {
  if (token.endsWith("ciones") && token.length > 7) {
    return token.slice(0, -2);
  }

  // No singularizar formas verbales como «tenéis», «usáis» o «canceláis».
  if (
    token.endsWith("s") &&
    token.length > 3 &&
    !/(ais|eis|ois)$/.test(token)
  ) {
    const singular = token.slice(0, -1);

    return singular === "mese" ? "mes" : singular;
  }

  return token;
}

function tokens(texto: string): string[] {
  const todas = normalizar(texto)
    .split(" ")
    .filter(Boolean)
    .map(raiz);

  const significativas = todas.filter(
    (token) => token.length > 1 && !STOPWORDS.has(token)
  );

  return significativas.length > 0 ? significativas : todas;
}

function distancia(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 1) return 2;

  const fila = Array.from({ length: b.length + 1 }, (_, i) => i);

  for (let i = 1; i <= a.length; i++) {
    let anterior = fila[0];
    fila[0] = i;

    for (let j = 1; j <= b.length; j++) {
      const guardado = fila[j];
      const coste = a[i - 1] === b[j - 1] ? 0 : 1;

      fila[j] = Math.min(fila[j] + 1, fila[j - 1] + 1, anterior + coste);
      anterior = guardado;
    }
  }

  return fila[b.length];
}

function coincide(a: string, b: string): boolean {
  if (a === b) return true;
  if (a.length < 6 || b.length < 6) return false;

  return distancia(a, b) <= 1;
}

function comunes(consulta: string[], objetivo: string[]): number {
  return consulta.filter((token) =>
    objetivo.some((candidato) => coincide(token, candidato))
  ).length;
}

export interface ChatResult {
  mejor: ChatEntry | null;
  puntuacion: number;
  sugerencias: ChatEntry[];
}

/**
 * Busca la respuesta más probable sin IA: normaliza el texto, compara palabras
 * clave y preguntas, y tolera un error de escritura por palabra. Si la mejor
 * coincidencia no llega al mínimo, devuelve `null` para que la interfaz ofrezca
 * alternativas y el enlace a soporte.
 */
export function buscarRespuesta(
  consulta: string,
  entradas: ChatEntry[]
): ChatResult {
  const normalizada = normalizar(consulta);
  const consultaTokens = tokens(consulta);

  if (!normalizada) {
    return { mejor: null, puntuacion: 0, sugerencias: populares(entradas) };
  }

  const puntuaciones = new Map<string, number>();
  let mejor: ChatEntry | null = null;
  let mejorPuntuacion = 0;

  for (const entrada of entradas) {
    let puntuacion = 0;

    for (const pregunta of entrada.preguntas) {
      if (normalizar(pregunta) === normalizada) {
        puntuacion += 200;
        continue;
      }

      const preguntaTokens = tokens(pregunta);
      const coincidencias = comunes(consultaTokens, preguntaTokens);
      const especificos = consultaTokens.filter(
        (token) => !GENERICAS.has(token)
      );

      if (
        coincidencias > 0 &&
        especificos.length > 0 &&
        coincidencias === consultaTokens.length &&
        consultaTokens.length >= 2
      ) {
        puntuacion += 45;
      } else {
        puntuacion += coincidencias * 6;
      }
    }

    for (const clave of entrada.palabrasClave) {
      const claveNormalizada = normalizar(clave);

      if (claveNormalizada === normalizada) {
        puntuacion += 120;
        continue;
      }

      if (
        claveNormalizada.includes(" ") &&
        normalizada.includes(claveNormalizada)
      ) {
        puntuacion += 35 + claveNormalizada.split(" ").length * 5;
        continue;
      }

      const claveTokens = tokens(clave);
      const coincidencias = comunes(consultaTokens, claveTokens);
      const especificosClave = claveTokens.filter(
        (token) => !GENERICAS.has(token)
      );

      if (
        coincidencias > 0 &&
        especificosClave.length > 0 &&
        coincidencias === claveTokens.length &&
        claveTokens.length >= 2
      ) {
        puntuacion += 24;
      } else {
        puntuacion += coincidencias * 5;
      }
    }

    if (normalizada.includes(normalizar(entrada.categoria))) {
      puntuacion += 4;
    }

    puntuaciones.set(entrada.id, puntuacion);

    if (puntuacion > mejorPuntuacion) {
      mejorPuntuacion = puntuacion;
      mejor = entrada;
    }
  }

  const minimo = consultaTokens.length <= 1 ? 12 : 16;

  if (mejorPuntuacion < minimo) {
    mejor = null;
  }

  const ordenadas = [...entradas]
    .filter((entrada) => entrada.id !== mejor?.id)
    .map((entrada) => ({
      entrada,
      puntuacion: puntuaciones.get(entrada.id) ?? 0,
    }))
    .sort((a, b) => b.puntuacion - a.puntuacion);

  const sugerencias = ordenadas
    .filter((item) => item.puntuacion >= 10)
    .slice(0, 3)
    .map((item) => item.entrada);

  return {
    mejor,
    puntuacion: mejorPuntuacion,
    sugerencias:
      sugerencias.length > 0 ? sugerencias : populares(entradas, mejor?.id),
  };
}

function populares(entradas: ChatEntry[], excluir?: string): ChatEntry[] {
  const porId = new Map(entradas.map((entrada) => [entrada.id, entrada]));

  return CHATBOT_POPULARES.map((id) => porId.get(id))
    .filter((entrada): entrada is ChatEntry => Boolean(entrada))
    .filter((entrada) => entrada.id !== excluir)
    .slice(0, 3);
}
