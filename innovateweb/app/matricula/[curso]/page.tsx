import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { canCohortEnroll } from "@/app/lib/domain";
import { getCourseBySlug } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import MatriculaClient from "./MatriculaClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Matrícula",
  robots: { index: false, follow: false },
};

export default async function MatriculaPage({
  params,
  searchParams,
}: {
  params: Promise<{ curso: string }>;
  searchParams: Promise<{ cohort?: string }>;
}) {
  const { curso } = await params;
  const { cohort: cohortParam } = await searchParams;
  const [detail, user] = await Promise.all([getCourseBySlug(curso), getSession()]);

  if (!detail) {
    notFound();
  }

  const chosenCohort =
    detail.cohorts.find((c) => c.id === cohortParam) ??
    detail.cohorts.find((c) => canCohortEnroll(c).canEnroll) ??
    detail.cohorts[0] ??
    null;

  return (
    <MatriculaClient
      course={detail.course}
      cohort={chosenCohort}
      user={user ? { id: user.id, name: user.name, email: user.email } : null}
    />
  );
}
