export interface SyllabusItem {
  mes: number;
  titulo: string;
  contenido: string;
  descripcion?: string;
}

export interface CourseRecord {
  id: number;
  slug: string;
  title: string;
  short_description: string;
  long_description: string;
  area: string;
  level: string;
  requirements: string;
  objectives: string;
  syllabus: SyllabusItem[];
  duration_months: number;
  duration_label: string;
  modality: string;
  tools: string[];
  deliverables: string[];
  price_cents: number;
  currency: string;
  tax_rate_bps: number;
  tax_included: boolean;
  status: string;
  image_url: string | null;
  seo_title: string;
  seo_description: string;
  published_at: string;
  content_version: number;
  sort_order: number;
  is_pack: boolean;
  pack_course_slugs: string[];
  pack_discount_pct: number;
}

export interface CohortRecord {
  id: string;
  course_id: number;
  internal_name: string;
  start_date: string;
  end_date: string;
  timezone: string;
  schedule_text: string;
  total_sessions: number;
  sessions_delivered: number;
  max_capacity: number;
  min_students: number;
  seats_reserved: number;
  seats_confirmed: number;
  teacher_email: string;
  teacher_name: string;
  status: string;
  meet_link: string | null;
  calendar_event_id: string | null;
  classroom_url: string | null;
  final_price_cents: number;
  enrollment_close_at: string;
}

/**
 * Precio de un pack: suma de sus cursos con el descuento indicado.
 * Se redondea al céntimo para evitar decimales flotantes.
 */
export function calculatePackPriceCents(
  prices: number[],
  discountPct: number
): number {
  const total = prices.reduce((acc, price) => acc + price, 0);
  const factor = 1 - discountPct / 100;

  return Math.round(total * factor);
}
