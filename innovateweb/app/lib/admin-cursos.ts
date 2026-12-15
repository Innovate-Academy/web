export interface CursoAdmin {
  id: number;
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  estado: string;
  duracion_meses: number;
  precio: number;
  resultado: string;
  programas: string[];
  orden: number;
  profe_id: string | null;
  Link_videollamada: string | null;
  dispo: boolean;
  created_at?: string;
}

export interface ModuloAdmin {
  id: number;
  curso_id: number;
  mes: number;
  titulo: string;
  contenido: string;
  descripcion: string | null;
  orden: number;
}

export interface ProfesorOpcion {
  id: string;
  nombre: string;
  email: string | null;
}

export interface CursoInput {
  slug: string;
  nombre: string;
  descripcion: string;
  icono: string;
  estado: string;
  duracion_meses: number;
  precio: number;
  resultado: string;
  programas: string[];
  orden: number;
  dispo: boolean;
  profe_id: string | null;
  Link_videollamada: string | null;
}

export type ResultadoCurso =
  | { ok: true; datos: CursoInput }
  | { ok: false; error: string };

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function texto(valor: unknown): string {
  return typeof valor === "string" ? valor.trim() : "";
}

function entero(valor: unknown): number | null {
  const numero =
    typeof valor === "number"
      ? valor
      : Number(String(valor ?? "").trim().replace(",", "."));

  if (!Number.isInteger(numero)) return null;

  return numero;
}

function decimal(valor: unknown): number | null {
  const numero =
    typeof valor === "number"
      ? valor
      : Number(String(valor ?? "").trim().replace(",", "."));

  if (!Number.isFinite(numero)) return null;

  return Math.round(numero * 100) / 100;
}

function lista(valor: unknown): string[] {
  const bruto = Array.isArray(valor)
    ? valor
    : typeof valor === "string"
      ? valor.split(/[,\n]/)
      : [];

  const limpios = bruto
    .map((item) => String(item).trim())
    .filter(Boolean)
    .map((item) => item.slice(0, 40));

  return Array.from(new Set(limpios)).slice(0, 40);
}

function slugSeguro(valor: string): string {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function normalizarCursoAdmin(fila: Record<string, unknown>): CursoAdmin {
  return {
    id: Number(fila.id),
    slug: texto(fila.slug),
    nombre: texto(fila.nombre),
    descripcion: texto(fila.descripcion),
    icono: texto(fila.icono),
    estado: texto(fila.estado) || "activo",
    duracion_meses: Number(fila.duracion_meses) || 0,
    precio: Number(fila.precio) || 0,
    resultado: texto(fila.resultado),
    programas: Array.isArray(fila.programas)
      ? fila.programas.map((item) => String(item).trim()).filter(Boolean)
      : [],
    orden: Number(fila.orden) || 0,
    profe_id: texto(fila.profe_id) || null,
    Link_videollamada: texto(fila.Link_videollamada) || null,
    dispo: fila.dispo === true,
    created_at: texto(fila.created_at) || undefined,
  };
}

export function normalizarModuloAdmin(
  fila: Record<string, unknown>
): ModuloAdmin {
  return {
    id: Number(fila.id),
    curso_id: Number(fila.curso_id),
    mes: Number(fila.mes) || 0,
    titulo: texto(fila.titulo),
    contenido: texto(fila.contenido),
    descripcion: texto(fila.descripcion) || null,
    orden: Number(fila.orden) || 0,
  };
}

export function parseCursoInput(body: unknown): ResultadoCurso {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Los datos del curso no son válidos." };
  }

  const datos = body as Record<string, unknown>;

  const nombre = texto(datos.nombre).slice(0, 120);
  const slug = slugSeguro(texto(datos.slug) || nombre);
  const descripcion = texto(datos.descripcion).slice(0, 8000);
  const resultado = texto(datos.resultado).slice(0, 4000);
  const icono = texto(datos.icono).slice(0, 30);
  const estado = texto(datos.estado).slice(0, 40) || "activo";
  const duracion = entero(datos.duracion_meses);
  const precio = decimal(datos.precio);
  const orden = entero(datos.orden);
  const programas = lista(datos.programas);
  const profe = texto(datos.profe_id);
  const link = texto(datos.Link_videollamada);

  if (!nombre) {
    return { ok: false, error: "El nombre del curso es obligatorio." };
  }

  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return {
      ok: false,
      error:
        "El slug solo puede tener letras minúsculas, números y guiones (por ejemplo: html-css).",
    };
  }

  if (!descripcion) {
    return { ok: false, error: "La descripción es obligatoria." };
  }

  if (!resultado) {
    return { ok: false, error: "El resultado u objetivo del curso es obligatorio." };
  }

  if (duracion === null || duracion <= 0 || duracion > 60) {
    return {
      ok: false,
      error: "La duración debe ser un número entero de meses entre 1 y 60.",
    };
  }

  if (precio === null || precio < 0 || precio > 1_000_000) {
    return {
      ok: false,
      error: "El precio debe ser un número mayor o igual que 0.",
    };
  }

  if (orden === null || orden < 0 || orden > 10000) {
    return {
      ok: false,
      error: "El orden debe ser un número entero entre 0 y 10000.",
    };
  }

  if (profe && !UUID.test(profe)) {
    return { ok: false, error: "El profesor seleccionado no es válido." };
  }

  if (link && !/^https?:\/\//i.test(link)) {
    return {
      ok: false,
      error: "El enlace de videollamada debe empezar por http:// o https://.",
    };
  }

  return {
    ok: true,
    datos: {
      slug,
      nombre,
      descripcion,
      icono,
      estado,
      duracion_meses: duracion,
      precio,
      resultado,
      programas,
      orden,
      dispo: datos.dispo === true,
      profe_id: profe || null,
      Link_videollamada: link || null,
    },
  };
}

export function parseModuloInput(
  body: unknown
): { ok: true; datos: Omit<ModuloAdmin, "id" | "curso_id"> } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Los datos del módulo no son válidos." };
  }

  const datos = body as Record<string, unknown>;
  const mes = entero(datos.mes);
  const titulo = texto(datos.titulo).slice(0, 160);
  const contenido = texto(datos.contenido).slice(0, 5000);
  const descripcion = texto(datos.descripcion).slice(0, 3000);
  const orden = entero(datos.orden);

  if (mes === null || mes < 1 || mes > 60) {
    return { ok: false, error: "El mes debe ser un número entero entre 1 y 60." };
  }

  if (!titulo) {
    return { ok: false, error: "El título del módulo es obligatorio." };
  }

  if (!contenido) {
    return { ok: false, error: "El contenido del módulo es obligatorio." };
  }

  if (orden === null || orden < 0 || orden > 10000) {
    return {
      ok: false,
      error: "El orden debe ser un número entero entre 0 y 10000.",
    };
  }

  return {
    ok: true,
    datos: {
      mes,
      titulo,
      contenido,
      descripcion: descripcion || null,
      orden,
    },
  };
}
