import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import ProfessorTabs from "@/app/components/profesor/ProfessorTabs";
import ProfessorGreeting from "@/app/components/profesor/ProfessorGreeting";

export const dynamic = "force-dynamic";

export default async function ProfesorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getSession();

  if (!user) {
    redirect("/login?next=/dashboard/profesor");
  }

  if (!(await esProfesor(user.email))) {
    redirect("/mis-cursos");
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand">
              Panel de profesor
            </p>
            <ProfessorGreeting nombre={user.name} />
            <p className="mt-1 truncate text-sm text-muted">{user.email}</p>
          </div>
          <Link
            href="/cursos"
            className="rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel"
          >
            Ver catálogo
          </Link>
        </header>

        <ProfessorTabs />

        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
