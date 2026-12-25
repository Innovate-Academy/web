export type AgeBracket = "adulto" | "14_17" | "menor_14";

export type CohortStatus =
  | "borrador"
  | "programada"
  | "abierta"
  | "completa"
  | "cerrada"
  | "en_curso"
  | "finalizada"
  | "cancelada";

export type EnrollmentStatus =
  | "PENDIENTE_PAGO"
  | "ACTIVA"
  | "CADUCADA"
  | "BAJA"
  | "CANCELADA";

export type PaymentStatus =
  | "CREADO"
  | "PENDIENTE"
  | "PAGADO"
  | "FALLIDO"
  | "CANCELADO"
  | "PARCIALMENTE_REEMBOLSADO"
  | "REEMBOLSADO"
  | "DISPUTADO"
  | "REVISION_MANUAL";

export type UserRole =
  | "direccion"
  | "administracion"
  | "profesor"
  | "soporte"
  | "marketing"
  | "desarrollo";

export type CollaboratorRole =
  | "Administrador"
  | "Marketing"
  | "Profesor"
  | "Staff"
  | "Gestor";

export type SupportCategory =
  | "duda_curso"
  | "pago"
  | "reembolso_cancelacion"
  | "problema_tecnico"
  | "privacidad"
  | "reclamacion"
  | "otro";

export type SupportPriority = "baja" | "normal" | "alta" | "urgente";

export type ApplicationStatus =
  | "recibida"
  | "info_adicional"
  | "entrevista"
  | "aceptada"
  | "no_seleccionada";

export type EmailTemplateKey =
  | "M-01"
  | "M-02"
  | "M-03"
  | "M-04"
  | "M-05"
  | "M-06"
  | "L-01"
  | "L-02"
  | "P-01"
  | "P-02"
  | "P-03"
  | "P-04"
  | "P-05"
  | "R-01"
  | "D-01"
  | "T-01";

export interface SyllabusModule {
  mes: number;
  titulo: string;
  contenido: string;
  descripcion?: string | null;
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
  syllabus: SyllabusModule[];
  duration_months: number;
  duration_label: string;
  modality: string;
  tools: string[];
  deliverables: string[];
  price_cents: number;
  currency: string;
  tax_rate_bps: number;
  tax_included: boolean;
  status: "borrador" | "publicado" | "archivado";
  image_url?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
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
  status: CohortStatus;
  meet_link: string | null;
  calendar_event_id: string | null;
  classroom_url: string | null;
  final_price_cents: number;
  enrollment_close_at: string | null;
}

export interface EnrollmentRecord {
  id: string;
  reference_code: string;
  user_id: string;
  cohort_id: string;
  course_id: number;
  pack_group_id: string | null;
  student_name: string;
  student_email: string;
  country: string;
  locale: string;
  prior_level: string | null;
  has_computer_and_internet: boolean;
  learning_goal: string | null;
  prior_knowledge: string | null;
  schedule_availability: string | null;
  previous_project_url: string | null;
  age_bracket: AgeBracket;
  start_consent: boolean;
  hold_until: string | null;
  withdrawn_at: string | null;
  status: EnrollmentStatus;
  created_at: string;
  updated_at: string;
}

export interface GuardianRecord {
  id: string;
  enrollment_id: string;
  full_name: string;
  email: string;
  relation: "padre" | "madre" | "tutor";
  legal_representative_declared: boolean;
  verified_at: string;
}

export interface PaymentRecord {
  id: string;
  enrollment_id: string;
  stripe_session_id: string | null;
  stripe_payment_intent_id: string | null;
  amount_cents: number;
  currency: string;
  fee_cents: number;
  status: PaymentStatus;
  paid_at: string | null;
  refunded_cents: number;
  refund_reason: string | null;
  billing_requested: boolean;
  billing_name: string | null;
  billing_country: string | null;
  billing_address: string | null;
  billing_tax_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface LegalAcceptanceRecord {
  id: string;
  enrollment_id: string | null;
  application_id: string | null;
  document_slug: string;
  document_version: string;
  accepted_at: string;
  accepted_by: "alumno" | "tutor" | "candidato";
  acceptor_email: string;
  ip_hash: string | null;
}

export interface WithdrawalRecord {
  id: string;
  enrollment_id: string;
  requested_at: string;
  ack_sent_at: string | null;
  reason: string | null;
  refund_amount_cents: number;
  sessions_total: number;
  sessions_delivered: number;
  sessions_remaining: number;
  status: "pendiente" | "aprobado" | "reembolsado" | "rechazado";
  processed_by: string | null;
  processed_at: string | null;
  stripe_refund_id: string | null;
}

export interface WaitlistRecord {
  id: string;
  cohort_id: string;
  course_id: number;
  email: string;
  name: string;
  status: "esperando" | "avisado" | "convertido";
  notified_at: string | null;
  created_at: string;
}

export interface SupportRequestRecord {
  id: string;
  ticket_code: string;
  name: string;
  email: string;
  category: SupportCategory;
  priority: SupportPriority;
  status: "abierto" | "en_progreso" | "resuelto" | "cerrado";
  message: string;
  assigned_to: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationRecord {
  id: string;
  user_id: string | null;
  email: string;
  full_name: string;
  country: string;
  timezone: string;
  role: CollaboratorRole;
  weekly_availability: string;
  start_date_from: string;
  related_experience: string;
  summary: string;
  portfolio_url: string | null;
  languages: string;
  answers: Record<string, string>;
  status: ApplicationStatus;
  reviewer_email: string | null;
  privacy_version: string;
  created_at: string;
  updated_at: string;
}

export interface EmailOutboxRecord {
  id: string;
  unique_key: string;
  template_key: EmailTemplateKey;
  recipient_email: string;
  subject: string;
  payload: Record<string, string>;
  status: "pendiente" | "enviado" | "fallido" | "rebotado" | "cancelado";
  attempts: number;
  next_attempt_at: string;
  last_error: string | null;
  provider_id: string | null;
  sent_at: string | null;
  created_at: string;
}

export interface ChannelMessageRecord {
  id: string;
  cohort_id: string;
  author_email: string;
  author_name: string;
  author_role: string;
  body: string;
  created_at: string;
}

export interface AuditLogRecord {
  id: string;
  actor_email: string;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  reason: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export const BASE_CURRENCY = "EUR";
export const HOLD_DURATION_MINUTES = 30;
export const WITHDRAWAL_DAYS = 14;

/**
 * Calcula el precio de un pack a partir de los cursos incluidos y el porcentaje de descuento.
 * Regla del manual (apartado 2 y 8.5): nunca escribir el precio de un pack a mano.
 */
export function calculatePackPriceCents(
  coursePricesCents: number[],
  discountPct = 15
): number {
  const sum = coursePricesCents.reduce((acc, price) => acc + price, 0);
  return Math.round((sum * (100 - discountPct)) / 100);
}

/**
 * Calcula las plazas libres de una cohorte descontando confirmadas y reservadas.
 */
export function getCohortFreeSeats(cohort: CohortRecord): number {
  return Math.max(
    0,
    cohort.max_capacity - cohort.seats_confirmed - cohort.seats_reserved
  );
}

/**
 * Calcula el reembolso de desistimiento según el manual (apartado 12.2):
 * - Antes del inicio de la cohorte: 100 %
 * - Después del inicio: importe × sesiones restantes ÷ sesiones totales
 */
export function calculateWithdrawalRefund(params: {
  amountCents: number;
  cohortStartDate: string;
  totalSessions: number;
  sessionsDelivered: number;
  now?: Date;
}): {
  beforeStart: boolean;
  refundAmountCents: number;
  sessionsRemaining: number;
  detailText: string;
} {
  const now = params.now ?? new Date();
  const start = new Date(params.cohortStartDate);
  const beforeStart = now.getTime() < start.getTime();

  if (beforeStart) {
    return {
      beforeStart: true,
      refundAmountCents: params.amountCents,
      sessionsRemaining: params.totalSessions,
      detailText:
        "Desistimiento comunicado antes del inicio de la cohorte: reembolso íntegro (100 %).",
    };
  }

  const total = Math.max(1, params.totalSessions);
  const delivered = Math.min(total, Math.max(0, params.sessionsDelivered));
  const remaining = Math.max(0, total - delivered);
  const refundAmountCents = Math.round((params.amountCents * remaining) / total);

  return {
    beforeStart: false,
    refundAmountCents,
    sessionsRemaining: remaining,
    detailText: `Cálculo proporcional: ${formatCents(params.amountCents)} × ${remaining} sesiones restantes ÷ ${total} sesiones totales.`,
  };
}

/**
 * Calcula el desglose de base imponible e IVA incluido en céntimos.
 */
export function extractTaxFromGrossCents(
  grossCents: number,
  taxRateBps = 2100
): { netCents: number; taxCents: number; grossCents: number } {
  const netCents = Math.round((grossCents * 10000) / (10000 + taxRateBps));
  const taxCents = grossCents - netCents;
  return { netCents, taxCents, grossCents };
}

export function formatCents(
  cents: number,
  currency = BASE_CURRENCY,
  locale = "es-ES"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatLocalizedDate(
  isoDate: string,
  timeZone = "Europe/Madrid",
  includeTime = false
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;

  return date.toLocaleString("es-ES", {
    timeZone,
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

export function isWithdrawalWindowOpen(
  paidOrCreatedAt: string,
  now = new Date()
): boolean {
  const start = new Date(paidOrCreatedAt);
  if (Number.isNaN(start.getTime())) return false;
  const diffDays = (now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays <= WITHDRAWAL_DAYS;
}

export function canCohortEnroll(cohort: CohortRecord, now = new Date()): {
  canEnroll: boolean;
  reason: "ok" | "full" | "started" | "closed";
} {
  if (cohort.status === "completa") {
    return { canEnroll: false, reason: "full" };
  }
  if (
    cohort.status === "en_curso" ||
    cohort.status === "finalizada" ||
    new Date(cohort.start_date).getTime() <= now.getTime()
  ) {
    return { canEnroll: false, reason: "started" };
  }
  if (
    cohort.status !== "abierta" ||
    (cohort.enrollment_close_at &&
      new Date(cohort.enrollment_close_at).getTime() <= now.getTime())
  ) {
    return { canEnroll: false, reason: "closed" };
  }
  if (getCohortFreeSeats(cohort) <= 0) {
    return { canEnroll: false, reason: "full" };
  }
  return { canEnroll: true, reason: "ok" };
}
