// Correos con acceso de profesor garantizado, aunque Supabase falle.
// Además, cualquier correo registrado en la tabla «profesores» de Supabase
// entra automáticamente como profesor (ver professor-role.ts).
export const PROFESOR_EMAILS_POR_DEFECTO = [
  "alec.alvarez.lobato@gmail.com",
  "innovatesoporte2026@gmail.com",
  // Cuenta de prueba con acceso de profesor. Quitar cuando termine la prueba.
  "jeanx9022@gmail.com",
];

export function getProfesorEmails(): string[] {
  const desdeEntorno = (process.env.PROFESOR_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);

  return Array.from(new Set([...PROFESOR_EMAILS_POR_DEFECTO, ...desdeEntorno]));
}

export function isProfesorEmail(email: string): boolean {
  return getProfesorEmails().includes(String(email).trim().toLowerCase());
}

export interface Profesor {
  id: string;
  nombre: string;
  email: string | null;
  foto: string | null;
  avatar_url: string | null;
  discord_avatar: string | null;
  bio: string | null;
  descripcion: string | null;
  created_at: string;
  user_id: string | null;
  iduser: string | null;
}

export interface CursoSupabase {
  id: number;
  slug: string;
  nombre: string;
  profe_id: string | null;
  estado: string;
  orden: number;
}

export interface HistorialItem {
  fecha: string;
  actor: string;
  id: string;
  alumno: string;
  email: string;
  curso: string;
  anterior: string;
  nuevo: string;
  motivo?: string;
}

export interface Nota {
  fecha: string;
  actor: string;
  id: string;
  alumno: string;
  curso: string;
  nota: string;
}

export const ESTADOS_ORDEN = ["En espera", "Cursando", "Completado"] as const;

export function anteriorEstado(estado: string): string | null {
  if (estado === "Completado") return "Cursando";
  if (estado === "Cursando") return "En espera";
  return null;
}

export function siguienteEstado(estado: string): string | null {
  if (estado === "En espera") return "Cursando";
  if (estado === "Cursando") return "Completado";
  return null;
}

export const ESTADOS_INFO: Record<
  string,
  { etiqueta: string; clase: string; punto: string }
> = {
  "En espera": {
    etiqueta: "En espera",
    clase: "bg-amber-100 text-amber-800",
    punto: "bg-amber-500",
  },
  Cursando: {
    etiqueta: "Cursando",
    clase: "bg-emerald-100 text-emerald-700",
    punto: "bg-emerald-500",
  },
  Completado: {
    etiqueta: "Completado",
    clase: "bg-brand/10 text-brand",
    punto: "bg-brand",
  },
};

export function resumirInscripciones(
  items: { estado: string }[]
): { total: number; espera: number; cursando: number; completado: number } {
  return {
    total: items.length,
    espera: items.filter((item) => item.estado === "En espera").length,
    cursando: items.filter((item) => item.estado === "Cursando").length,
    completado: items.filter((item) => item.estado === "Completado").length,
  };
}

export function formatearFecha(valor: string): string {
  if (!valor) return "—";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) return valor;

  return fecha.toLocaleDateString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatearFechaHora(valor: string): string {
  if (!valor) return "—";

  const fecha = new Date(valor);

  if (Number.isNaN(fecha.getTime())) return valor;

  return fecha.toLocaleString("es-ES", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
