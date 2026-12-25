import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { resolveUserRoles } from "../lib/repository";
import { getSession } from "../lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Configuración de cuenta",
  robots: { index: false, follow: false },
};

export default async function ConfiguracionPage() {
  const user = await getSession();
  if (!user) {
    redirect("/login?next=/configuracion");
  }

  const roles = await resolveUserRoles(user.email);

  return (
    <main className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-xs font-semibold uppercase tracking-widest text-brand">
        Cuenta web
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Configuración</h1>
      <p className="mt-2 text-sm text-muted">
        Datos básicos de tu cuenta de Innovate Academy y accesos disponibles.
      </p>

      <section className="mt-8 rounded-2xl border border-border bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-foreground">Datos de la cuenta</h2>
        <dl className="grid gap-4 text-xs sm:grid-cols-2">
          <div>
            <dt className="text-muted">Nombre</dt>
            <dd className="mt-1 font-semibold text-foreground">{user.name}</dd>
          </div>
          <div>
            <dt className="text-muted">Correo verificado</dt>
            <dd className="mt-1 font-semibold text-foreground">{user.email}</dd>
          </div>
          <div>
            <dt className="text-muted">Identificador interno</dt>
            <dd className="mt-1 font-mono text-foreground">{user.id}</dd>
          </div>
          <div>
            <dt className="text-muted">Idioma de trabajo</dt>
            <dd className="mt-1 text-foreground">Español (es)</dd>
          </div>
          <div>
            <dt className="text-muted">Roles asignados</dt>
            <dd className="mt-1 text-foreground">
              {roles.length > 0 ? roles.join(", ") : "Alumno"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-panel/60 p-6 text-xs space-y-3">
        <h2 className="text-sm font-bold text-foreground">Privacidad y derechos</h2>
        <p className="text-muted leading-relaxed">
          Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad desde{" "}
          <Link href="/soporte" className="font-semibold text-brand underline">
            Soporte
          </Link>{" "}
          (categoría Privacidad) o consultando la{" "}
          <Link href="/privacidad" className="font-semibold text-brand underline">
            Política de privacidad
          </Link>
          .
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <Link
            href="/mi-curso"
            className="rounded-lg bg-brand px-4 py-2 font-semibold text-white hover:bg-brand-hover"
          >
            Ir a Mi Curso
          </Link>
          <Link
            href="/desistimiento"
            className="rounded-lg border border-border bg-white px-4 py-2 font-semibold text-foreground hover:bg-gray-50"
          >
            Desistimiento y reembolsos
          </Link>
        </div>
      </section>
    </main>
  );
}
