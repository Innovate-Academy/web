import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/session";
import { isProfesorEmail } from "@/app/lib/professor";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSession();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  if (isProfesorEmail(user.email)) {
    redirect("/dashboard/profesor");
  }

  redirect("/mis-cursos");
}
