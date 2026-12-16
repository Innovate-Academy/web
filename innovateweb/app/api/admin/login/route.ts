import { cookies } from "next/headers";
import {
  ADMIN_COOKIE,
  adminPanelConfigured,
  adminSessionCookieOptions,
  createAdminSessionValue,
  verifyAdminPassword,
} from "@/app/lib/admin-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!adminPanelConfigured()) {
    return Response.json(
      {
        error:
          "El back office no está configurado. Añade ADMIN_PANEL_PASSWORD en Vercel y vuelve a desplegar.",
      },
      { status: 503 }
    );
  }

  let password = "";

  try {
    const body = (await request.json()) as { password?: unknown };
    password = typeof body.password === "string" ? body.password : "";
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  if (!verifyAdminPassword(password)) {
    // Pequeña espera para frenar intentos automatizados.
    await new Promise((resolve) => setTimeout(resolve, 600));

    return Response.json(
      { error: "La contraseña no es correcta." },
      { status: 401 }
    );
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, createAdminSessionValue(), adminSessionCookieOptions());

  return Response.json({ ok: true });
}
