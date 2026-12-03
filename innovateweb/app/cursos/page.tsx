import type { Metadata } from "next";
import { getCatalogWithCohorts } from "../lib/repository";
import CursosClient from "./CursosClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cursos y Packs",
  description:
    "Catálogo de cursos y packs de programación en directo por Google Meet con matrícula directa y precios con IVA incluido.",
};

export default async function CursosPage() {
  const { courses } = await getCatalogWithCohorts();
  return <CursosClient courses={courses} />;
}
