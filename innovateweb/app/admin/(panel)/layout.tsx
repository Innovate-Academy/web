import type { Metadata } from "next";
import { requireAdminPage } from "@/app/lib/admin-auth";
import AdminNav from "@/app/components/admin/AdminNav";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Back office",
  robots: { index: false, follow: false },
};

export default async function AdminPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdminPage();

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Back office
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground">
              Gestión de cursos
            </h1>
            <p className="mt-1 text-sm text-muted">
              Los cambios se guardan en Supabase o, en desarrollo sin credenciales,
              en el catálogo local.
            </p>
          </div>
        </header>

        <AdminNav />

        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
