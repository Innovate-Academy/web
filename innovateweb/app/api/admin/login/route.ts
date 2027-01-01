import { cookies } from "next/headers";
import { createHash, createHmac, timingSafeEqual } from "crypto";
import {
  ADMIN_COOKIE,
  adminPanelConfigured,
  adminSessionCookieOptions,
  createAdminSessionValue,
} from "@/app/lib/admin-auth";
import { verifyGoogleCredential } from "@/app/lib/google-auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!adminPanelConfigured()) {
    return Response.json(
      { error: "El back office no está configurado." },
      { status: 503 }
    );
  }

  let credential = "";
  try {
    const body = (await request.json()) as { credential?: unknown };
    credential = typeof body.credential === "string" ? body.credential : "";
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const user = await verifyGoogleCredential(credential);
  if (!user) {
    return Response.json({ error: "No se pudo verificar Google." }, { status: 401 });
  }

  const allowed = (process.env.ADMIN_ALLOWED_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (!allowed.includes(user.email)) {
    // alerta de seguridad
    try {
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${(process.env.RESEND_API_KEY ?? "").trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Innovate Academy <onboarding@resend.dev>",
          to: [process.env.ADMIN_ALERT_EMAIL ?? "alec.alvarez.lobato@gmail.com"],
          subject: "Intento de acceso no autorizado al panel admin",
          html: `<p>El correo ${user.email} intentó acceder al panel de administración y no está autorizado.</p>`,
        }),
      });
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 600));
    return Response.json({ error: "Acceso no autorizado." }, { status: 403 });
  }

  const store = await cookies();
  store.set(ADMIN_COOKIE, createAdminSessionValue(), adminSessionCookieOptions());

  return Response.json({ ok: true });
}