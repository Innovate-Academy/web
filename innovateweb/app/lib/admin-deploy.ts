import { after } from "next/server";

/**
 * El chatbot se genera en tiempo de build desde Supabase
 * (`scripts/generate-chatbot-knowledge.mjs`). Para que los cambios del back
 * office lleguen al chatbot sin esperar a un despliegue manual, lanzamos un
 * Vercel Deploy Hook después de guardar. La variable es opcional: si no está
 * configurada, los cambios se verán en el chatbot en el próximo despliegue.
 */
export function revalidarChatbotTrasCambio(): void {
  const hook = (process.env.VERCEL_DEPLOY_HOOK_URL ?? "").trim();

  if (!hook) return;

  after(async () => {
    try {
      const respuesta = await fetch(hook, {
        method: "POST",
        signal: AbortSignal.timeout(15_000),
      });

      if (!respuesta.ok) {
        console.error(
          `[admin] El Deploy Hook de Vercel respondió ${respuesta.status}.`
        );
      }
    } catch (err) {
      console.error("[admin] No se pudo lanzar el Deploy Hook de Vercel:", err);
    }
  });
}

export function deployHookConfigurado(): boolean {
  return Boolean((process.env.VERCEL_DEPLOY_HOOK_URL ?? "").trim());
}
