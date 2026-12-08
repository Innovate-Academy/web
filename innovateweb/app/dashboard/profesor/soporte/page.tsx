import Link from "next/link";
import { getSession } from "@/app/lib/session";
import { listarChatsSoporte } from "@/app/lib/chat-soporte";
import { mensajeError } from "@/app/lib/professor-data";
import { formatearFechaHora } from "@/app/lib/professor";

export const dynamic = "force-dynamic";

function Badge({ estado }: { estado: string }) {
  const abierto = estado !== "cerrado";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        abierto
          ? "bg-emerald-50 text-emerald-700"
          : "bg-panel text-muted"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          abierto ? "bg-emerald-500" : "bg-muted"
        }`}
        aria-hidden="true"
      />
      {abierto ? "Abierto" : "Cerrado"}
    </span>
  );
}

export default async function SoportePanelPage() {
  const user = await getSession();

  if (!user) return null;

  let chats: Awaited<ReturnType<typeof listarChatsSoporte>> = [];
  let error = "";

  try {
    chats = await listarChatsSoporte(user.email);
  } catch (err) {
    error = mensajeError(err);
  }

  const abiertos = chats.filter((chat) => chat.estado !== "cerrado").length;

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-foreground">Soporte en vivo</h1>
          <p className="mt-1 text-sm text-muted">
            {abiertos > 0
              ? `${abiertos} conversación${abiertos === 1 ? "" : "es"} abierta${abiertos === 1 ? "" : "s"}.`
              : "No hay conversaciones abiertas."}
          </p>
        </div>
        <p className="text-xs text-muted">
          Se actualiza cada vez que abres esta página.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}

      {!error && chats.length === 0 && (
        <div className="rounded-xl border border-border bg-white px-5 py-10 text-center">
          <p className="text-sm font-semibold text-foreground">
            Todavía no hay conversaciones
          </p>
          <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-muted">
            Cuando alguien pida hablar con una persona desde el chat de la web,
            aparecerá aquí y recibirás un aviso por Gmail.
          </p>
        </div>
      )}

      {chats.length > 0 && (
        <ul className="space-y-3">
          {chats.map((chat) => (
            <li key={chat.id}>
              <Link
                href={`/dashboard/profesor/soporte/${chat.id}`}
                className="block rounded-xl border border-border bg-white p-4 transition-colors hover:border-brand/40 hover:bg-brand/5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-foreground">
                      {chat.nombre || "Visitante"}
                    </p>
                    <p className="truncate text-xs text-muted">{chat.email}</p>
                  </div>
                  <Badge estado={chat.estado} />
                </div>

                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-foreground">
                  {chat.ultimoMensaje || "Sin mensajes."}
                </p>

                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                  <span>{formatearFechaHora(chat.actualizado)}</span>
                  <span>
                    {chat.mensajes} mensaje{chat.mensajes === 1 ? "" : "s"}
                  </span>
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
