import type {
  CampoFormulario,
  FormularioPostulacion,
} from "./formularios";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_LONGITUD_EMAIL = 160;

export type RespuestaFormateada = {
  seccion: string;
  pregunta: string;
  respuesta: string;
};

export type ResultadoFormulario =
  | {
      ok: true;
      valores: Record<string, string>;
      formateadas: RespuestaFormateada[];
      nombre: string;
      email: string;
    }
  | { ok: false; error: string };

/**
 * Limpia caracteres de control (salvo saltos de línea y tabuladores) y
 * normaliza los saltos de línea. No sustituye el escape en HTML: el correo
 * siempre escapa los valores con escapar_() en Apps Script y React escapa el
 * texto en pantalla.
 */
export function limpiarTexto(valor: unknown): string {
  if (typeof valor === "number" && Number.isFinite(valor)) {
    return String(valor);
  }

  if (typeof valor !== "string") return "";

  return valor
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();
}

export function limpiarLinea(valor: unknown): string {
  return limpiarTexto(valor).replace(/\s*\n+\s*/g, " ").trim();
}

export function esEmailValido(valor: string): boolean {
  const limpio = limpiarLinea(valor);
  return (
    limpio.length > 0 &&
    limpio.length <= MAX_LONGITUD_EMAIL &&
    !/[\r\n]/.test(limpio) &&
    EMAIL_RE.test(limpio)
  );
}

function esHostInterno(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");

  if (
    host === "localhost" ||
    host === "0.0.0.0" ||
    host === "::1" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    return true;
  }

  if (
    host.startsWith("127.") ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.")
  ) {
    return true;
  }

  return /^172\.(1[6-9]|2\d|3[01])\./.test(host);
}

/**
 * Devuelve una URL http(s) normalizada o "" si el valor está vacío.
 * Devuelve null si el enlace no es seguro o no es válido.
 */
export function normalizarUrlSegura(valor: string): string | null {
  const limpio = limpiarLinea(valor);

  if (!limpio) return "";
  if (limpio.length > 300) return null;
  if (/[\s"'<>`\\]/.test(limpio)) return null;

  let url: URL;

  try {
    url = new URL(limpio);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname) return null;
  if (url.username || url.password) return null;
  if (esHostInterno(url.hostname)) return null;
  if (url.href.length > 300) return null;

  return url.href;
}

function validarCampo(
  campo: CampoFormulario,
  valorOriginal: unknown,
  puesto: string
): { ok: true; valor: string } | { ok: false; error: string } {
  if (
    valorOriginal !== undefined &&
    valorOriginal !== null &&
    typeof valorOriginal !== "string" &&
    typeof valorOriginal !== "number"
  ) {
    return {
      ok: false,
      error: `El valor del campo "${campo.label}" no es válido.`,
    };
  }

  let valor = limpiarTexto(valorOriginal);

  if (campo.tipo === "text") {
    valor = limpiarLinea(valor);
  }

  if (!valor) {
    if (campo.requerido) {
      return { ok: false, error: `Completa el campo: ${campo.label}` };
    }
    return { ok: true, valor: "" };
  }

  if (campo.maxLength && valor.length > campo.maxLength) {
    return {
      ok: false,
      error: `El campo "${campo.label}" es demasiado largo.`,
    };
  }

  switch (campo.tipo) {
    case "email":
      if (!esEmailValido(valor)) {
        return { ok: false, error: "El correo no es válido." };
      }
      return { ok: true, valor: valor.toLowerCase() };

    case "url": {
      const url = normalizarUrlSegura(valor);
      if (url === null) {
        return {
          ok: false,
          error: `El campo "${campo.label}" debe ser un enlace válido que empiece por https://.`,
        };
      }
      return { ok: true, valor: url };
    }

    case "number": {
      const numero = Number(valor);

      if (!Number.isFinite(numero) || !Number.isInteger(numero)) {
        return {
          ok: false,
          error: `El campo "${campo.label}" debe ser un número entero.`,
        };
      }

      if (campo.min !== undefined && numero < campo.min) {
        if (puesto === "Profesor" && campo.id === "edad") {
          return {
            ok: false,
            error: "Debes ser mayor de 18 años para postular como profesor.",
          };
        }
        return {
          ok: false,
          error: `El campo "${campo.label}" es demasiado bajo.`,
        };
      }

      if (campo.max !== undefined && numero > campo.max) {
        return {
          ok: false,
          error: `El campo "${campo.label}" es demasiado alto.`,
        };
      }

      return { ok: true, valor: String(numero) };
    }

    case "radio":
      if (!campo.opciones || !campo.opciones.includes(valor)) {
        return {
          ok: false,
          error: `Selecciona una opción válida para "${campo.label}".`,
        };
      }
      return { ok: true, valor };

    default:
      return { ok: true, valor };
  }
}

export function validarFormulario(
  formulario: FormularioPostulacion,
  entrada: Record<string, unknown>,
  puesto: string
): ResultadoFormulario {
  const valores: Record<string, string> = {};
  const formateadas: RespuestaFormateada[] = [];

  for (const seccion of formulario.secciones) {
    for (const campo of seccion.campos) {
      if (campo.tipo === "archivos") continue;

      const resultado = validarCampo(
        campo,
        entrada[campo.id],
        puesto
      );

      if (!resultado.ok) return resultado;

      valores[campo.id] = resultado.valor;

      if (resultado.valor) {
        formateadas.push({
          seccion: limpiarLinea(seccion.titulo),
          pregunta: limpiarLinea(campo.label),
          respuesta: resultado.valor,
        });
      }
    }
  }

  return {
    ok: true,
    valores,
    formateadas,
    nombre: limpiarLinea(valores.nombre ?? ""),
    email: limpiarLinea(valores.email ?? "").toLowerCase(),
  };
}
