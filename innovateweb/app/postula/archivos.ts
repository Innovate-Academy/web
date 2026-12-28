export const MAX_ARCHIVOS_POSTULACION = 5;
export const MAX_TAMANO_ARCHIVO_MB = 10;
export const MAX_TAMANO_ARCHIVO_BYTES =
  MAX_TAMANO_ARCHIVO_MB * 1024 * 1024;

type InfoTipoArchivo = {
  mime: string;
  etiqueta: string;
};

export const TIPOS_ARCHIVO_PERMITIDOS: Record<string, InfoTipoArchivo> = {
  jpg: { mime: "image/jpeg", etiqueta: "JPG" },
  jpeg: { mime: "image/jpeg", etiqueta: "JPEG" },
  png: { mime: "image/png", etiqueta: "PNG" },
  webp: { mime: "image/webp", etiqueta: "WEBP" },
  gif: { mime: "image/gif", etiqueta: "GIF" },
  pdf: { mime: "application/pdf", etiqueta: "PDF" },
  doc: { mime: "application/msword", etiqueta: "DOC" },
  docx: {
    mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    etiqueta: "DOCX",
  },
  ppt: { mime: "application/vnd.ms-powerpoint", etiqueta: "PPT" },
  pptx: {
    mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    etiqueta: "PPTX",
  },
  xls: { mime: "application/vnd.ms-excel", etiqueta: "XLS" },
  xlsx: {
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    etiqueta: "XLSX",
  },
  txt: { mime: "text/plain", etiqueta: "TXT" },
  csv: { mime: "text/csv", etiqueta: "CSV" },
  md: { mime: "text/markdown", etiqueta: "MD" },
  psd: { mime: "image/vnd.adobe.photoshop", etiqueta: "PSD" },
  ai: { mime: "application/pdf", etiqueta: "AI" },
  fig: { mime: "application/octet-stream", etiqueta: "FIG" },
  mp4: { mime: "video/mp4", etiqueta: "MP4" },
  mov: { mime: "video/quicktime", etiqueta: "MOV" },
  webm: { mime: "video/webm", etiqueta: "WEBM" },
  mp3: { mime: "audio/mpeg", etiqueta: "MP3" },
  wav: { mime: "audio/wav", etiqueta: "WAV" },
};

export const EXTENSIONES_PERMITIDAS = Object.keys(TIPOS_ARCHIVO_PERMITIDOS);

export const MIME_PERMITIDOS = Array.from(
  new Set(Object.values(TIPOS_ARCHIVO_PERMITIDOS).map((tipo) => tipo.mime))
);

export type ArchivoValidado =
  | {
      ok: true;
      nombre: string;
      extension: string;
      mime: string;
    }
  | { ok: false; error: string };

export function obtenerExtension(nombre: string): string {
  const base = nombre.split(/[\\/]/).pop() ?? "";
  const indice = base.lastIndexOf(".");

  if (indice <= 0 || indice === base.length - 1) return "";

  return base.slice(indice + 1).toLowerCase();
}

export function validarArchivo(
  nombreOriginal: unknown,
  tamanoOriginal: unknown
): ArchivoValidado {
  if (typeof nombreOriginal !== "string") {
    return { ok: false, error: "El nombre del archivo no es válido." };
  }

  const nombre = nombreOriginal.trim();

  if (!nombre || nombre.length > 255) {
    return { ok: false, error: "El nombre del archivo no es válido." };
  }

  if (
    /[\u0000-\u001F\u007F]/.test(nombre) ||
    /[\\/]/.test(nombre) ||
    nombre.includes("..") ||
    nombre.startsWith(".")
  ) {
    return { ok: false, error: "El nombre del archivo no es válido." };
  }

  const extension = obtenerExtension(nombre);
  const info = TIPOS_ARCHIVO_PERMITIDOS[extension];

  if (!info) {
    return {
      ok: false,
      error: `Formato no permitido. Usa: ${EXTENSIONES_PERMITIDAS.join(", ")}.`,
    };
  }

  if (typeof tamanoOriginal !== "number" || !Number.isFinite(tamanoOriginal)) {
    return { ok: false, error: "El tamaño del archivo no es válido." };
  }

  const tamano = Math.trunc(tamanoOriginal);

  if (tamano <= 0) {
    return { ok: false, error: "El archivo está vacío." };
  }

  if (tamano > MAX_TAMANO_ARCHIVO_BYTES) {
    return {
      ok: false,
      error: `Cada archivo puede pesar como máximo ${MAX_TAMANO_ARCHIVO_MB} MB.`,
    };
  }

  return { ok: true, nombre, extension, mime: info.mime };
}

export function nombreAlmacenamiento(
  nombre: string,
  extension: string
): string {
  const sinExtension = nombre.slice(
    0,
    Math.max(0, nombre.length - extension.length - 1)
  );

  const base = sinExtension
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

  return `${base || "archivo"}.${extension}`;
}
