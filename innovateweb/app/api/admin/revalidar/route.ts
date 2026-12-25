import { requireAdminApi } from "@/app/lib/admin-auth";
import { deployHookConfigurado } from "@/app/lib/admin-deploy";

export const dynamic = "force-dynamic";

export async function POST() {
  const denegado = await requireAdminApi();

  if (denegado) return denegado;

  const hook = (process.env.VERCEL_DEPLOY_HOOK_URL ?? "").trim();

  if (!hook) {
    return Response.json(
      {
        error:
          "Falta configurar VERCEL_DEPLOY_HOOK_URL en Vercel para actualizar el chatbot desde aquí. Mientras tanto, los cambios se aplicarán en el próximo despliegue.",
      },
      { status: 503 }
    );
  }

  try {
    const respuesta = await fetch(hook, {
      method: "POST",
      signal: AbortSignal.timeout(15_000),
    });

    if (!respuesta.ok) {
      return Response.json(
        {
          error: `Vercel respondió ${respuesta.status} al lanzar el despliegue.`,
        },
        { status: 502 }
      );
    }

    return Response.json({ ok: true, configurado: deployHookConfigurado() });
  } catch (err) {
    console.error("[admin] No se pudo lanzar el Deploy Hook:", err);

    return Response.json(
      { error: "No se pudo contactar con Vercel. Inténtalo de nuevo." },
      { status: 502 }
    );
  }
}
