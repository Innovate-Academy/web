import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AdminLoginForm from "@/app/components/admin/AdminLoginForm";
import {
  adminPanelConfigured,
  isAdminAuthenticated,
} from "@/app/lib/admin-auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Acceso al back office",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  if (await isAdminAuthenticated()) {
    redirect("/admin");
  }

  const configurado = adminPanelConfigured();

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-background px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Innovate Academy
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
            Back office
          </h1>
          <p className="mt-2 text-sm text-muted">
            Zona privada para gestionar cursos, precios y programas.
          </p>
        </div>

        {configurado ? (
          <AdminLoginForm />
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900">
            <p className="font-semibold">El back office aún no está activado.</p>
            <p className="mt-2 text-xs">
              Añade la variable{" "}
              <code className="rounded bg-white px-1 py-0.5 text-[11px]">
                ADMIN_PANEL_PASSWORD
              </code>{" "}
              en Vercel (Settings → Environment Variables), vuelve a desplegar y
              esta pantalla pedirá esa contraseña.
            </p>
          </div>
        )}

        <p className="mt-6 text-center text-xs text-muted">
          Esta página no está enlazada desde la web pública.
        </p>
      </div>
    </main>
  );
}
