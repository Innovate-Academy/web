import { notFound } from "next/navigation";
import CourseDetailView from "@/app/components/CourseDetailView";
import { getCourseBySlug } from "@/app/lib/repository";

export const dynamic = "force-dynamic";

export default async function CursoProgramaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const detail = await getCourseBySlug(slug);
  if (!detail) {
    notFound();
  }
  return (
    <CourseDetailView
      course={detail.course}
      cohorts={detail.cohorts}
      includedCourses={detail.includedCourses}
      hasLiveCohortData={detail.hasLiveCohortData}
    />
  );
}
