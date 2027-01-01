import AdminOverview from "@/app/components/admin/AdminOverview";
import { getAdminDashboardData } from "@/app/lib/admin-dashboard";
import { mensajeErrorAdmin } from "@/app/lib/supabase-admin";

export const dynamic = "force-dynamic";

export default async function AdminHomePage() {
  let data: Awaited<ReturnType<typeof getAdminDashboardData>> | null = null;
  let errorMessage: string | null = null;

  try {
    data = await getAdminDashboardData();
  } catch (error) {
    errorMessage = mensajeErrorAdmin(error);
  }

  if (data) return <AdminOverview data={data} />;

  return (
    <section
      role="alert"
      className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-relaxed text-amber-900"
    >
      <h2 className="font-semibold">
        No se pudo cargar el panel con datos reales.
      </h2>
      <p className="mt-2 text-xs">{errorMessage}</p>
      <p className="mt-3 text-xs">
        Comprueba que están desplegadas las tablas{" "}
        <code className="rounded bg-white px-1 py-0.5">
          profiles, courses, cohorts, enrollments, payments
        </code>{" "}
        del esquema v3 y que{" "}
        <code className="rounded bg-white px-1 py-0.5">
          SUPABASE_SERVICE_ROLE_KEY
        </code>{" "}
        está configurada en el servidor.
      </p>
    </section>
  );
}
