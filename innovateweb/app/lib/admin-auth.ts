import { createHash, createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const ADMIN_COOKIE = "admin_session";
export const ADMIN_MAX_AGE = 60 * 60 * 12;

const ADMIN_MESSAGE = "innovate-admin-password-v2";

function adminSecret(): string {
  const dedicado = (process.env.ADMIN_PANEL_SECRET ?? "").trim();
  const sesion = (process.env.SESSION_SECRET ?? "").trim();
  const password = (process.env.ADMIN_PANEL_PASSWORD ?? "").trim();

  return dedicado || sesion || password;
}

/**
 * El back office solo se activa cuando existe ADMIN_PANEL_PASSWORD en el
 * entorno (Vercel → Settings → Environment Variables). Sin esa variable nadie
 * puede iniciar sesión, ni siquiera con una contraseña vacía.
 */
export function adminPanelConfigured(): boolean {
  const emails = (process.env.ADMIN_ALLOWED_EMAILS ?? "").trim();
  return Boolean(emails);
}

function iguales(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();

  return timingSafeEqual(hashA, hashB);
}

export function verifyAdminPassword(password: string): boolean {
  const esperado = (process.env.ADMIN_PANEL_PASSWORD ?? "").trim();

  if (!esperado) return false;

  return iguales(String(password ?? ""), esperado);
}

function firmaSesion(emitido: string): string {
  return createHmac("sha256", adminSecret())
    .update(`${ADMIN_MESSAGE}:${emitido}`)
    .digest("base64url");
}

export function createAdminSessionValue(): string {
  const emitido = Math.floor(Date.now() / 1000).toString(36);

  return `${emitido}.${firmaSesion(emitido)}`;
}

export function adminSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: ADMIN_MAX_AGE,
  };
}

function isValidAdminCookie(value: string | undefined): boolean {
  if (!value) return false;
  const [emitido, firma] = value.split(".");
  if (!emitido || !firma) return false;

  const esperada = firmaSesion(emitido);
  if (!iguales(firma, esperada)) return false;
  const segundos = Number.parseInt(emitido, 36);
  if (!Number.isFinite(segundos)) return false;
  const edad = Math.floor(Date.now() / 1000) - segundos;
  return edad >= 0 && edad <= ADMIN_MAX_AGE;
}

export async function isAdminAuthenticated(): Promise<boolean> {
  if (!adminPanelConfigured()) return false;
  const store = await cookies();
  return isValidAdminCookie(store.get(ADMIN_COOKIE)?.value);
}

/**
 * Para páginas del panel. Redirige al login si no hay sesión de administrador.
 */
export async function requireAdminPage(): Promise<void> {
  if (!adminPanelConfigured() || !(await isAdminAuthenticated())) {
    redirect("/panel-gestion-9x7/login");
  }
}

/**
 * Para rutas de API. Comprueba la contraseña maestra mediante la cookie firmada.
 */
export async function requireAdminApi(): Promise<Response | null> {
  if (!adminPanelConfigured()) {
    return Response.json(
      { error: "El panel de administración no está configurado." },
      { status: 503 }
    );
  }

  const store = await cookies();
  if (!isValidAdminCookie(store.get(ADMIN_COOKIE)?.value)) {
    return Response.json({ error: "Inicia sesión en el panel de administración." }, { status: 401 });
  }

  return null;
}
