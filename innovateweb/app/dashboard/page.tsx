import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSession();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  if (await esProfesor(user.email)) {
    redirect("/dashboard/profesor");
  }

  redirect("/mis-cursos");
}
