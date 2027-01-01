import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import CourseDetailView from "../components/CourseDetailView";
import { getCourseBySlug } from "../lib/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}): Promise<Metadata> {
  const { c } = await searchParams;
  if (!c) return { title: "Ficha de curso" };
  const data = await getCourseBySlug(c);
  if (!data) return { title: "Curso no encontrado" };
  return {
    title: data.course.seo_title ?? data.course.title,
    description: data.course.seo_description ?? data.course.short_description,
  };
}

export default async function CursoQueryPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string }>;
}) {
  const { c } = await searchParams;
  if (!c) {
    redirect("/cursos");
  }

  const detail = await getCourseBySlug(c);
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
