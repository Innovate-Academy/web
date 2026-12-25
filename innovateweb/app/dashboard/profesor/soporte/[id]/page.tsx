import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/app/lib/session";
import { obtenerChatSoporte } from "@/app/lib/chat-soporte";
import type { RespuestaChatSoporte } from "@/app/lib/chat-soporte";
import { mensajeError } from "@/app/lib/professor-data";
import SoporteConversacion from "@/app/components/profesor/SoporteConversacion";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SoporteDetallePage({ params }: PageProps) {
  const user = await getSession();

  if (!user) return null;

  const { id } = await params;

  let datos: RespuestaChatSoporte | null = null;
  let error = "";

  try {
    datos = await obtenerChatSoporte(user.email, id);
  } catch (err) {
    error = mensajeError(err);

    if (error.toLowerCase().includes("no encontramos")) {
      notFound();
    }
  }

  if (!datos) {
    return (
      <section className="space-y-4">
        <Link
          href="/dashboard/profesor/soporte"
          className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
        >
          ← Volver a todas las conversaciones
        </Link>

        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700"
        >
          {error || "No se pudo cargar la conversación."}
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <Link
        href="/dashboard/profesor/soporte"
        className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
      >
        ← Volver a todas las conversaciones
      </Link>

      <SoporteConversacion
        id={id}
        chatInicial={datos.chat}
        mensajesIniciales={datos.messages}
      />
    </section>
  );
}
