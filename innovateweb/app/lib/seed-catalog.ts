import type { CohortRecord, CourseRecord } from "./domain";
import seedCatalog from "./seed-catalog.json";

/**
 * Catálogo local de cursos y cohortes. Es la fuente de verdad del catálogo
 * cuando no hay cursos V3 en Supabase y también la usa
 * `scripts/generate-chatbot-knowledge.mjs` para generar la base del chatbot.
 */
export const SEED_COURSES: CourseRecord[] =
  seedCatalog.courses as unknown as CourseRecord[];

export const SEED_COHORTS: CohortRecord[] =
  seedCatalog.cohorts as unknown as CohortRecord[];

export const SEED_COURSES_BASE: CourseRecord[] = SEED_COURSES.filter(
  (course) => !course.is_pack
);
