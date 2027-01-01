import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { randomUUID } from "crypto";
import fs from "fs";
import os from "os";
import path from "path";
import {
  calculatePackPriceCents,
  calculateWithdrawalRefund,
  canCohortEnroll,
  extractTaxFromGrossCents,
  formatCents,
  formatLocalizedDate,
  HOLD_DURATION_MINUTES,
  type ApplicationRecord,
  type ApplicationStatus,
  type AuditLogRecord,
  type ChannelMessageRecord,
  type CohortRecord,
  type CohortStatus,
  type CourseRecord,
  type EmailOutboxRecord,
  type EmailTemplateKey,
  type EnrollmentRecord,
  type GuardianRecord,
  type LegalAcceptanceRecord,
  type PaymentRecord,
  type SupportCategory,
  type SupportPriority,
  type SupportRequestRecord,
  type UserRole,
  type WaitlistRecord,
  type WithdrawalRecord,
} from "./domain";
import { buildOutboxDraft, deliverEmailNow } from "./email-service";
import { getLegalDocMeta, LEGAL_INFO } from "./legal";
import { getEnvRolesForEmail } from "./rbac";
import { SEED_COHORTS, SEED_COURSES } from "./seed-catalog";

interface StoreData {
  courses: CourseRecord[];
  cohorts: CohortRecord[];
  enrollments: EnrollmentRecord[];
  payments: PaymentRecord[];
  guardians: GuardianRecord[];
  legalAcceptances: LegalAcceptanceRecord[];
  marketingConsents: { id: string; email: string; granted_at: string; revoked_at: string | null; origin: string }[];
  withdrawals: WithdrawalRecord[];
  waitlistEntries: WaitlistRecord[];
  applications: ApplicationRecord[];
  supportRequests: SupportRequestRecord[];
  emailOutbox: EmailOutboxRecord[];
  emailLogs: { id: string; outbox_id: string | null; template_key: string; recipient_email: string; status: string; provider_id: string | null; detail: string | null; created_at: string }[];
  bouncedEmails: string[];
  webhookEvents: { id: string; stripe_event_id: string; event_type: string; processed_at: string }[];
  invoices: { id: string; payment_id: string; invoice_number: string; status: string; issued_at: string; amount_cents: number; tax_cents: number; currency: string; billing_name: string | null; billing_tax_id: string | null }[];
  channelMessages: ChannelMessageRecord[];
  userRoles: { id: string; email: string; role: UserRole; scope: string; granted_by: string; granted_at: string; revoked_at: string | null }[];
  auditLogs: AuditLogRecord[];
}

function createInitialStore(): StoreData {
  return {
    courses: structuredClone(SEED_COURSES),
    cohorts: structuredClone(SEED_COHORTS),
    enrollments: [],
    payments: [],
    guardians: [],
    legalAcceptances: [],
    marketingConsents: [],
    withdrawals: [],
    waitlistEntries: [],
    applications: [],
    supportRequests: [],
    emailOutbox: [],
    emailLogs: [],
    bouncedEmails: [],
    webhookEvents: [],
    invoices: [],
    channelMessages: [
      {
        id: "msg-welcome-1",
        cohort_id: SEED_COHORTS[0].id,
        author_email: "soporte@innovateacademy.site",
        author_name: "Equipo Innovate Academy",
        author_role: "soporte",
        body: "Bienvenidos al canal moderado de la cohorte. Aquí compartiremos avisos de clase y dudas académicas sin exponer teléfonos personales.",
        created_at: new Date().toISOString(),
      },
    ],
    userRoles: [],
    auditLogs: [],
  };
}

let memoryStore: StoreData | null = null;
let lockQueue: Promise<unknown> = Promise.resolve();

function getStoreFilePath(): string {
  const localDir = path.join(process.cwd(), ".tmp");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return path.join(localDir, "innovate-v3-store.json");
  } catch {
    return path.join(os.tmpdir(), "innovate-v3-store.json");
  }
}

function loadStore(): StoreData {
  if (memoryStore) return memoryStore;
  const filePath = getStoreFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      const base = createInitialStore();
      memoryStore = {
        ...base,
        ...parsed,
        courses: parsed.courses && parsed.courses.length > 0 ? parsed.courses : base.courses,
        cohorts: parsed.cohorts && parsed.cohorts.length > 0 ? parsed.cohorts : base.cohorts,
      };
      return memoryStore;
    }
  } catch {
    // fallback to clean seed
  }
  memoryStore = createInitialStore();
  return memoryStore;
}

function saveStore(store: StoreData): void {
  const filePath = getStoreFilePath();
  try {
    fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf8");
  } catch (error) {
    if (process.env.NODE_ENV === "development") throw error;
    memoryStore = store;
    console.error("No se pudo persistir el almacén local:", error);
    return;
  }
  memoryStore = store;
}

export async function withStoreLock<T>(fn: (store: StoreData) => Promise<T> | T): Promise<T> {
  const next = lockQueue.then(async () => {
    const store = loadStore();
    const result = await fn(store);
    saveStore(store);
    return result;
  });
  lockQueue = next.catch(() => undefined);
  return next;
}

function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

let supabaseV3TablesAvailable: boolean | null = null;
let lastSupabaseCheck = 0;

async function hasSupabaseV3Tables(): Promise<boolean> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return false;
  const now = Date.now();
  if (supabaseV3TablesAvailable !== null && now - lastSupabaseCheck < 60_000) {
    return supabaseV3TablesAvailable;
  }
  const sb = getSupabaseAdmin();
  if (!sb) {
    supabaseV3TablesAvailable = false;
    lastSupabaseCheck = now;
    return false;
  }
  const { error } = await sb.from("courses").select("id").limit(1);
  supabaseV3TablesAvailable = !error;
  lastSupabaseCheck = now;
  return supabaseV3TablesAvailable;
}

/**
 * Libera reservas caducadas de matrículas PENDIENTE_PAGO y recalcula seats_reserved.
 */
export function releaseExpiredHoldsInStore(store: StoreData, now = new Date()): number {
  let released = 0;
  for (const enrollment of store.enrollments) {
    if (
      enrollment.status === "PENDIENTE_PAGO" &&
      enrollment.hold_until &&
      new Date(enrollment.hold_until).getTime() < now.getTime()
    ) {
      enrollment.status = "CADUCADA";
      enrollment.updated_at = now.toISOString();
      const payment = store.payments.find((p) => p.enrollment_id === enrollment.id);
      if (payment && (payment.status === "CREADO" || payment.status === "PENDIENTE")) {
        payment.status = "CANCELADO";
        payment.updated_at = now.toISOString();
      }
      released += 1;
    }
  }

  for (const cohort of store.cohorts) {
    cohort.seats_reserved = store.enrollments.filter(
      (e) =>
        e.cohort_id === cohort.id &&
        e.status === "PENDIENTE_PAGO" &&
        (!e.hold_until || new Date(e.hold_until).getTime() >= now.getTime())
    ).length;
    cohort.seats_confirmed = store.enrollments.filter(
      (enrollment) =>
        enrollment.cohort_id === cohort.id && enrollment.status === "ACTIVA"
    ).length;
  }

  return released;
}

function appendAudit(
  store: StoreData,
  params: {
    actorEmail: string;
    actorRole: string;
    action: string;
    entityType: string;
    entityId: string;
    reason?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  store.auditLogs.unshift({
    id: randomUUID(),
    actor_email: params.actorEmail,
    actor_role: params.actorRole,
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId,
    reason: params.reason ?? null,
    metadata: params.metadata ?? {},
    created_at: new Date().toISOString(),
  });
}

async function queueAndSendEmailInStore(
  store: StoreData,
  params: {
    uniqueKey: string;
    templateKey: EmailTemplateKey;
    recipientEmail: string;
    payload: Record<string, string>;
  }
): Promise<EmailOutboxRecord> {
  const existing = store.emailOutbox.find((e) => e.unique_key === params.uniqueKey);
  if (existing) return existing;

  const recipient = params.recipientEmail.trim().toLowerCase();
  const draft = buildOutboxDraft(params);
  const now = new Date().toISOString();

  const outboxItem: EmailOutboxRecord = {
    id: randomUUID(),
    ...draft,
    status: "pendiente",
    attempts: 0,
    next_attempt_at: now,
    last_error: null,
    provider_id: null,
    sent_at: null,
    created_at: now,
  };

  if (store.bouncedEmails.includes(recipient)) {
    outboxItem.status = "rebotado";
    outboxItem.last_error = "Dirección bloqueada por rebote permanente previo.";
    store.emailOutbox.unshift(outboxItem);
    store.emailLogs.unshift({
      id: randomUUID(),
      outbox_id: outboxItem.id,
      template_key: outboxItem.template_key,
      recipient_email: recipient,
      status: "rebotado",
      provider_id: null,
      detail: outboxItem.last_error,
      created_at: now,
    });
    return outboxItem;
  }

  store.emailOutbox.unshift(outboxItem);
  const result = await deliverEmailNow(outboxItem);
  outboxItem.attempts = 1;

  if (result.ok) {
    outboxItem.status = "enviado";
    outboxItem.provider_id = result.providerId;
    outboxItem.sent_at = new Date().toISOString();
    outboxItem.last_error = null;
  } else {
    outboxItem.status = "fallido";
    outboxItem.last_error = result.error;
    outboxItem.next_attempt_at = new Date(Date.now() + 5 * 60_000).toISOString();
  }

  store.emailLogs.unshift({
    id: randomUUID(),
    outbox_id: outboxItem.id,
    template_key: outboxItem.template_key,
    recipient_email: recipient,
    status: outboxItem.status,
    provider_id: outboxItem.provider_id,
    detail: result.simulated ? "Enviado en modo prueba local" : outboxItem.last_error,
    created_at: new Date().toISOString(),
  });

  return outboxItem;
}

export async function getCatalogWithCohorts(): Promise<{
  courses: (CourseRecord & { cohorts: CohortRecord[]; nextCohort: CohortRecord | null })[];
}> {
  // Intentar sincronizar títulos/descripciones desde Supabase si existen `courses` o `cursos`
  const v3Ready = await hasSupabaseV3Tables();
  if (v3Ready) {
    const sb = getSupabaseAdmin();
    if (sb) {
      const [{ data: dbCourses }, { data: dbCohorts }] = await Promise.all([
        sb.from("courses").select("*").eq("status", "publicado").order("sort_order", { ascending: true }),
        sb.from("cohorts").select("*").order("start_date", { ascending: true }),
      ]);
      if (dbCourses && dbCourses.length > 0) {
        const courses = (dbCourses as CourseRecord[]).map((course) => {
          const cohorts = ((dbCohorts ?? []) as CohortRecord[]).filter((c) => c.course_id === course.id);
          const nextCohort =
            cohorts.find((c) => canCohortEnroll(c).canEnroll) ?? cohorts[0] ?? null;
          return { ...course, cohorts, nextCohort };
        });
        return { courses };
      }
    }
  }

  return withStoreLock((store) => {
    releaseExpiredHoldsInStore(store);

    // Recalcular precios de packs dinámicamente desde los cursos base
    const baseMap = new Map(
      store.courses.filter((c) => !c.is_pack).map((c) => [c.slug, c.price_cents])
    );
    for (const course of store.courses) {
      if (course.is_pack && course.pack_course_slugs.length > 0) {
        const prices = course.pack_course_slugs
          .map((slug) => baseMap.get(slug) ?? 0)
          .filter((p) => p > 0);
        if (prices.length > 0) {
          course.price_cents = calculatePackPriceCents(prices, course.pack_discount_pct || 15);
          for (const ch of store.cohorts) {
            if (ch.course_id === course.id) {
              ch.final_price_cents = course.price_cents;
            }
          }
        }
      }
    }

    const published = store.courses
      .filter((c) => c.status === "publicado")
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((course) => {
        const cohorts = store.cohorts
          .filter((c) => c.course_id === course.id)
          .sort((a, b) => a.start_date.localeCompare(b.start_date));
        const nextCohort =
          cohorts.find((c) => canCohortEnroll(c).canEnroll) ?? cohorts[0] ?? null;
        return { ...course, cohorts, nextCohort };
      });

    return { courses: published };
  });
}

export async function getCourseBySlug(slug: string): Promise<{
  course: CourseRecord;
  cohorts: CohortRecord[];
  includedCourses: CourseRecord[];
  hasLiveCohortData: boolean;
} | null> {
  const hasLiveCohortData = await hasSupabaseV3Tables();
  const { courses } = await getCatalogWithCohorts();
  const found = courses.find((c) => c.slug === slug);
  if (!found) return null;

  const includedCourses = found.is_pack
    ? courses.filter((c) => found.pack_course_slugs.includes(c.slug))
    : [];

  return {
    course: found,
    cohorts: found.cohorts,
    includedCourses,
    hasLiveCohortData,
  };
}

export async function getCohortAvailability(cohortId: string): Promise<{
  cohort: CohortRecord;
  course: CourseRecord;
  occupiedSeats: number;
  freeSeats: number;
  enrollmentState: "ok" | "full" | "started" | "closed";
} | null> {
  if (await hasSupabaseV3Tables()) {
    const sb = getSupabaseAdmin();
    if (!sb) throw new Error("No se pudo crear el cliente de Supabase.");

    const now = new Date().toISOString();
    const [cohortResult, activeResult, pendingResult] = await Promise.all([
      sb.from("cohorts").select("*").eq("id", cohortId).maybeSingle(),
      sb
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("cohort_id", cohortId)
        .eq("status", "ACTIVA"),
      sb
        .from("enrollments")
        .select("id", { count: "exact", head: true })
        .eq("cohort_id", cohortId)
        .eq("status", "PENDIENTE_PAGO")
        .gt("hold_until", now),
    ]);
    if (cohortResult.error) throw new Error(cohortResult.error.message);
    if (activeResult.error) throw new Error(activeResult.error.message);
    if (pendingResult.error) throw new Error(pendingResult.error.message);
    if (!cohortResult.data) return null;

    const cohort = cohortResult.data as CohortRecord;
    const { data: courseData, error: courseError } = await sb
      .from("courses")
      .select("*")
      .eq("id", cohort.course_id)
      .maybeSingle();
    if (courseError) throw new Error(courseError.message);
    if (!courseData) return null;

    const occupiedSeats =
      (activeResult.count ?? 0) + (pendingResult.count ?? 0);
    const actualCohort = {
      ...cohort,
      seats_confirmed: occupiedSeats,
      seats_reserved: 0,
    };
    const state = canCohortEnroll(actualCohort);
    return {
      cohort: actualCohort,
      course: courseData as CourseRecord,
      occupiedSeats,
      freeSeats: Math.max(0, cohort.max_capacity - occupiedSeats),
      enrollmentState: state.reason,
    };
  }

  return withStoreLock((store) => {
    releaseExpiredHoldsInStore(store);
    const cohort = store.cohorts.find((c) => c.id === cohortId);
    if (!cohort) return null;
    const course = store.courses.find((c) => c.id === cohort.course_id);
    if (!course) return null;
    const occupiedSeats = store.enrollments.filter(
      (enrollment) =>
        enrollment.cohort_id === cohort.id &&
        (enrollment.status === "ACTIVA" ||
          enrollment.status === "PENDIENTE_PAGO")
    ).length;
    const actualCohort = {
      ...cohort,
      seats_confirmed: occupiedSeats,
      seats_reserved: 0,
    };
    const state = canCohortEnroll(actualCohort);
    const freeSeats = Math.max(
      0,
      cohort.max_capacity - occupiedSeats
    );
    return {
      cohort: actualCohort,
      course: { ...course },
      occupiedSeats,
      freeSeats,
      enrollmentState: state.reason,
    };
  });
}

export async function createPendingEnrollmentWithHold(params: {
  userId: string;
  courseSlug: string;
  cohortId: string;
  studentName: string;
  studentEmail: string;
  country: string;
  locale: string;
  priorLevel: string;
  hasComputerAndInternet: boolean;
  learningGoal: string;
  priorKnowledge: string;
  scheduleAvailability: string;
  previousProjectUrl: string;
  ageBracket: "adulto" | "14_17" | "menor_14";
  guardian?: {
    fullName: string;
    email: string;
    relation: "padre" | "madre" | "tutor";
    legalRepDeclared: boolean;
  };
  billing?: {
    requested: boolean;
    name: string;
    country: string;
    address: string;
    taxId: string;
  };
  marketingOptIn: boolean;
  ipHash: string;
}): Promise<
  | {
      ok: true;
      enrollment: EnrollmentRecord;
      payment: PaymentRecord;
      course: CourseRecord;
      cohort: CohortRecord;
    }
  | { ok: false; status: number; code: string; error: string }
> {
  return withStoreLock((store) => {
    const now = new Date();
    releaseExpiredHoldsInStore(store, now);

    const course = store.courses.find(
      (c) => c.slug === params.courseSlug && c.status === "publicado"
    );
    if (!course) {
      return {
        ok: false,
        status: 404,
        code: "COURSE_NOT_FOUND",
        error: "Curso no encontrado.",
      };
    }

    const cohort = store.cohorts.find(
      (c) => c.id === params.cohortId && c.course_id === course.id
    );
    if (!cohort) {
      return {
        ok: false,
        status: 404,
        code: "COHORT_NOT_FOUND",
        error: "Cohorte no encontrada para este curso.",
      };
    }

    const availability = canCohortEnroll(cohort, now);
    if (!availability.canEnroll) {
      const msg =
        availability.reason === "full"
          ? "Esta cohorte ya está completa. Puedes apuntarte a la lista de espera."
          : availability.reason === "started"
            ? "Esta cohorte ya ha comenzado y no admite nuevas incorporaciones."
            : "Esta cohorte no está abierta a matrícula.";
      return {
        ok: false,
        status: 409,
        code: `COHORT_${availability.reason.toUpperCase()}`,
        error: msg,
      };
    }

    const normalizedEmail = params.studentEmail.trim().toLowerCase();

    // Evitar doble clic / duplicados activos del mismo alumno en la misma cohorte
    const duplicate = store.enrollments.find(
      (e) =>
        e.cohort_id === cohort.id &&
        e.student_email === normalizedEmail &&
        (e.status === "ACTIVA" || e.status === "PENDIENTE_PAGO")
    );

    if (duplicate) {
      if (duplicate.status === "ACTIVA") {
        return {
          ok: false,
          status: 409,
          code: "ALREADY_ENROLLED",
          error: "Ya tienes una matrícula activa en esta cohorte.",
        };
      }
      const existingPayment = store.payments.find(
        (p) => p.enrollment_id === duplicate.id
      );
      if (existingPayment) {
        return {
          ok: true,
          enrollment: { ...duplicate },
          payment: { ...existingPayment },
          course: { ...course },
          cohort: { ...cohort },
        };
      }
    }

    // Si es un pack, verificar que todos los cursos incluidos tienen plazas libres (o crear submatrículas vinculadas)
    const packGroupId = course.is_pack ? randomUUID() : null;
    const holdUntil = new Date(
      now.getTime() + HOLD_DURATION_MINUTES * 60_000
    ).toISOString();

    const enrollmentId = randomUUID();
    const referenceCode = `MAT-${now.getUTCFullYear()}-${enrollmentId.slice(0, 6).toUpperCase()}`;

    const enrollment: EnrollmentRecord = {
      id: enrollmentId,
      reference_code: referenceCode,
      user_id: params.userId,
      cohort_id: cohort.id,
      course_id: course.id,
      pack_group_id: packGroupId,
      student_name: params.studentName,
      student_email: normalizedEmail,
      country: params.country,
      locale: params.locale,
      prior_level: params.priorLevel || null,
      has_computer_and_internet: params.hasComputerAndInternet,
      learning_goal: params.learningGoal || null,
      prior_knowledge: params.priorKnowledge || null,
      schedule_availability: params.scheduleAvailability || null,
      previous_project_url: params.previousProjectUrl || null,
      age_bracket: params.ageBracket,
      start_consent: true,
      hold_until: holdUntil,
      withdrawn_at: null,
      status: "PENDIENTE_PAGO",
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    cohort.seats_reserved += 1;
    store.enrollments.unshift(enrollment);

    // Si es un pack, generar también una matrícula hija por cada curso incluido en el pack
    if (course.is_pack && course.pack_course_slugs.length > 0) {
      for (const childSlug of course.pack_course_slugs) {
        const childCourse = store.courses.find((c) => c.slug === childSlug);
        if (!childCourse) continue;
        const childCohort = store.cohorts.find(
          (ch) => ch.course_id === childCourse.id && canCohortEnroll(ch, now).canEnroll
        );
        if (!childCohort) continue;
        childCohort.seats_reserved += 1;
        const childId = randomUUID();
        store.enrollments.unshift({
          ...enrollment,
          id: childId,
          reference_code: `${referenceCode}-${childSlug.slice(0, 3).toUpperCase()}`,
          cohort_id: childCohort.id,
          course_id: childCourse.id,
          pack_group_id: packGroupId,
        });
      }
    }

    const acceptorRole: "alumno" | "tutor" =
      params.ageBracket === "adulto" ? "alumno" : "tutor";
    const acceptorEmail =
      acceptorRole === "tutor" && params.guardian?.email
        ? params.guardian.email
        : normalizedEmail;

    if (params.ageBracket !== "adulto" && params.guardian) {
      store.guardians.push({
        id: randomUUID(),
        enrollment_id: enrollment.id,
        full_name: params.guardian.fullName,
        email: params.guardian.email,
        relation: params.guardian.relation,
        legal_representative_declared: params.guardian.legalRepDeclared,
        verified_at: now.toISOString(),
      });
    }

    const docsToAccept = ["terminos-servicios", "privacidad", "desistimiento"];
    if (params.ageBracket !== "adulto") {
      docsToAccept.push("familias");
    }

    for (const slug of docsToAccept) {
      const meta = getLegalDocMeta(slug);
      store.legalAcceptances.push({
        id: randomUUID(),
        enrollment_id: enrollment.id,
        application_id: null,
        document_slug: slug,
        document_version: meta?.version ?? "2.0",
        accepted_at: now.toISOString(),
        accepted_by: acceptorRole,
        acceptor_email: acceptorEmail,
        ip_hash: params.ipHash,
      });
    }

    if (params.marketingOptIn) {
      store.marketingConsents.push({
        id: randomUUID(),
        email: normalizedEmail,
        granted_at: now.toISOString(),
        revoked_at: null,
        origin: "matricula",
      });
    }

    const amountCents = cohort.final_price_cents || course.price_cents;
    const payment: PaymentRecord = {
      id: randomUUID(),
      enrollment_id: enrollment.id,
      stripe_session_id: null,
      stripe_payment_intent_id: null,
      amount_cents: amountCents,
      currency: course.currency,
      fee_cents: 0,
      status: "CREADO",
      paid_at: null,
      refunded_cents: 0,
      refund_reason: null,
      billing_requested: Boolean(params.billing?.requested),
      billing_name: params.billing?.requested ? params.billing.name : null,
      billing_country: params.billing?.requested ? params.billing.country : null,
      billing_address: params.billing?.requested ? params.billing.address : null,
      billing_tax_id: params.billing?.requested ? params.billing.taxId : null,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };
    store.payments.unshift(payment);

    return {
      ok: true,
      enrollment: { ...enrollment },
      payment: { ...payment },
      course: { ...course },
      cohort: { ...cohort },
    };
  });
}

export async function attachStripeSessionToPayment(params: {
  paymentId: string;
  sessionId: string;
}): Promise<void> {
  await withStoreLock((store) => {
    const payment = store.payments.find((p) => p.id === params.paymentId);
    if (!payment) return;
    payment.stripe_session_id = params.sessionId;
    payment.status = "PENDIENTE";
    payment.updated_at = new Date().toISOString();
  });
}

export async function processStripeWebhookEvent(params: {
  stripeEventId: string;
  eventType: string;
  sessionId?: string | null;
  paymentIntentId?: string | null;
  amountTotal?: number | null;
  currency?: string | null;
  paymentStatus?: string | null;
  amountRefunded?: number | null;
}): Promise<{
  duplicate: boolean;
  handled: boolean;
  detail: string;
}> {
  return withStoreLock(async (store) => {
    if (
      store.webhookEvents.some((ev) => ev.stripe_event_id === params.stripeEventId)
    ) {
      return {
        duplicate: true,
        handled: true,
        detail: "Evento duplicado ignorado por idempotencia.",
      };
    }

    const now = new Date();
    store.webhookEvents.push({
      id: randomUUID(),
      stripe_event_id: params.stripeEventId,
      event_type: params.eventType,
      processed_at: now.toISOString(),
    });

    const payment = store.payments.find(
      (p) =>
        (params.sessionId && p.stripe_session_id === params.sessionId) ||
        (params.paymentIntentId &&
          p.stripe_payment_intent_id === params.paymentIntentId)
    );

    if (!payment) {
      return {
        duplicate: false,
        handled: false,
        detail: "No se encontró registro de pago asociado.",
      };
    }

    const enrollment = store.enrollments.find((e) => e.id === payment.enrollment_id);
    if (!enrollment) {
      return {
        duplicate: false,
        handled: false,
        detail: "Matrícula asociada no encontrada.",
      };
    }

    const cohort = store.cohorts.find((c) => c.id === enrollment.cohort_id);
    const course = store.courses.find((c) => c.id === enrollment.course_id);

    if (
      params.eventType === "checkout.session.completed" ||
      params.eventType === "checkout.session.async_payment_succeeded"
    ) {
      if (
        params.eventType === "checkout.session.completed" &&
        params.paymentStatus &&
        params.paymentStatus !== "paid"
      ) {
        payment.status = "PENDIENTE";
        payment.updated_at = now.toISOString();
        await queueAndSendEmailInStore(store, {
          uniqueKey: `m02:${payment.id}`,
          templateKey: "M-02",
          recipientEmail: enrollment.student_email,
          payload: {
            nombre: enrollment.student_name,
            curso: course?.title ?? "Curso",
            referencia_solicitud: enrollment.reference_code,
          },
        });
        return { duplicate: false, handled: true, detail: "Pago diferido pendiente (M-02)." };
      }

      const amountOk =
        params.amountTotal === undefined ||
        params.amountTotal === null ||
        params.amountTotal === payment.amount_cents;
      const currencyOk =
        !params.currency ||
        params.currency.toUpperCase() === payment.currency.toUpperCase();

      if (!amountOk || !currencyOk) {
        payment.status = "REVISION_MANUAL";
        payment.updated_at = now.toISOString();
        appendAudit(store, {
          actorEmail: "stripe-webhook",
          actorRole: "sistema",
          action: "payment_mismatch",
          entityType: "payment",
          entityId: payment.id,
          reason: "Importe o moneda discrepante en webhook",
          metadata: {
            expectedAmount: payment.amount_cents,
            receivedAmount: params.amountTotal,
            expectedCurrency: payment.currency,
            receivedCurrency: params.currency,
          },
        });
        return {
          duplicate: false,
          handled: true,
          detail: "Importe o moneda discrepante: marcado para revisión manual.",
        };
      }

      if (enrollment.status !== "ACTIVA") {
        payment.status = "PAGADO";
        payment.paid_at = now.toISOString();
        payment.stripe_payment_intent_id =
          params.paymentIntentId ?? payment.stripe_payment_intent_id;
        payment.updated_at = now.toISOString();

        const targetEnrollments = enrollment.pack_group_id
          ? store.enrollments.filter((e) => e.pack_group_id === enrollment.pack_group_id)
          : [enrollment];

        for (const target of targetEnrollments) {
          if (target.status === "PENDIENTE_PAGO") {
            const targetCohort = store.cohorts.find((c) => c.id === target.cohort_id);
            if (targetCohort) {
              targetCohort.seats_reserved = Math.max(0, targetCohort.seats_reserved - 1);
              targetCohort.seats_confirmed += 1;
              if (
                targetCohort.seats_confirmed >= targetCohort.max_capacity &&
                targetCohort.status === "abierta"
              ) {
                targetCohort.status = "completa";
              }
            }
          }
          target.status = "ACTIVA";
          target.hold_until = null;
          target.updated_at = now.toISOString();
        }

        // Generar documento de pago / factura interna
        const tax = extractTaxFromGrossCents(payment.amount_cents, course?.tax_rate_bps ?? 2100);
        const invoiceNum = `INV-${now.getUTCFullYear()}-${String(store.invoices.length + 1).padStart(4, "0")}`;
        store.invoices.push({
          id: randomUUID(),
          payment_id: payment.id,
          invoice_number: invoiceNum,
          status: "emitida",
          issued_at: now.toISOString(),
          amount_cents: payment.amount_cents,
          tax_cents: tax.taxCents,
          currency: payment.currency,
          billing_name: payment.billing_name ?? enrollment.student_name,
          billing_tax_id: payment.billing_tax_id,
        });

        await queueAndSendEmailInStore(store, {
          uniqueKey: `m01:${enrollment.id}`,
          templateKey: "M-01",
          recipientEmail: enrollment.student_email,
          payload: {
            nombre: enrollment.student_name,
            curso: course?.title ?? "Curso",
            cohorte: cohort?.internal_name ?? "",
            importe: formatCents(payment.amount_cents, payment.currency).replace(/\s*[€$].*$/, ""),
            moneda: payment.currency,
            referencia: enrollment.reference_code,
            fecha_inicio: cohort
              ? formatLocalizedDate(cohort.start_date, cohort.timezone)
              : "",
            horario: cohort?.schedule_text ?? "",
            zona_horaria: cohort?.timezone ?? "Europe/Madrid",
          },
        });

        // Si es menor de 18, informar también al tutor (apartado 10)
        const guardian = store.guardians.find((g) => g.enrollment_id === enrollment.id);
        if (guardian && guardian.email !== enrollment.student_email) {
          await queueAndSendEmailInStore(store, {
            uniqueKey: `m01-tutor:${enrollment.id}`,
            templateKey: "M-01",
            recipientEmail: guardian.email,
            payload: {
              nombre: guardian.full_name,
              curso: course?.title ?? "Curso",
              cohorte: cohort?.internal_name ?? "",
              importe: formatCents(payment.amount_cents, payment.currency),
              moneda: payment.currency,
              referencia: enrollment.reference_code,
              fecha_inicio: cohort
                ? formatLocalizedDate(cohort.start_date, cohort.timezone)
                : "",
              horario: cohort?.schedule_text ?? "",
              zona_horaria: cohort?.timezone ?? "Europe/Madrid",
            },
          });
        }
      }

      return { duplicate: false, handled: true, detail: "Pago confirmado y matrícula activada." };
    }

    if (
      params.eventType === "checkout.session.expired" ||
      params.eventType === "checkout.session.async_payment_failed"
    ) {
      const isFailed = params.eventType === "checkout.session.async_payment_failed";
      payment.status = isFailed ? "FALLIDO" : "CANCELADO";
      payment.updated_at = now.toISOString();

      const targetEnrollments = enrollment.pack_group_id
        ? store.enrollments.filter((e) => e.pack_group_id === enrollment.pack_group_id)
        : [enrollment];

      for (const target of targetEnrollments) {
        if (target.status === "PENDIENTE_PAGO") {
          const targetCohort = store.cohorts.find((c) => c.id === target.cohort_id);
          if (targetCohort) {
            targetCohort.seats_reserved = Math.max(0, targetCohort.seats_reserved - 1);
          }
          target.status = "CADUCADA";
          target.updated_at = now.toISOString();
        }
      }

      await queueAndSendEmailInStore(store, {
        uniqueKey: `m03:${payment.stripe_session_id ?? payment.id}`,
        templateKey: "M-03",
        recipientEmail: enrollment.student_email,
        payload: {
          nombre: enrollment.student_name,
          curso: course?.title ?? "Curso",
          enlace_reintento: `${LEGAL_INFO.web}/matricula/${course?.slug ?? ""}`,
        },
      });

      return { duplicate: false, handled: true, detail: "Sesión expirada/fallida y plaza liberada." };
    }

    if (params.eventType === "charge.refunded") {
      const refunded = params.amountRefunded ?? payment.amount_cents;
      payment.refunded_cents = refunded;
      payment.status =
        refunded >= payment.amount_cents ? "REEMBOLSADO" : "PARCIALMENTE_REEMBOLSADO";
      payment.updated_at = now.toISOString();
      return { duplicate: false, handled: true, detail: "Reembolso registrado en webhook." };
    }

    if (params.eventType === "charge.dispute.created") {
      payment.status = "DISPUTADO";
      payment.updated_at = now.toISOString();
      appendAudit(store, {
        actorEmail: "stripe-webhook",
        actorRole: "sistema",
        action: "charge_dispute_created",
        entityType: "payment",
        entityId: payment.id,
        reason: "Disputa abierta en Stripe — requiere revisión de Dirección",
      });
      return { duplicate: false, handled: true, detail: "Disputa registrada para Dirección." };
    }

    return { duplicate: false, handled: false, detail: `Evento no manejado: ${params.eventType}` };
  });
}

export async function getPaymentReturnStatus(sessionId: string): Promise<{
  payment: PaymentRecord;
  enrollment: EnrollmentRecord;
  course: CourseRecord;
  cohort: CohortRecord;
} | null> {
  return withStoreLock((store) => {
    releaseExpiredHoldsInStore(store);
    const payment = store.payments.find((p) => p.stripe_session_id === sessionId);
    if (!payment) return null;
    const enrollment = store.enrollments.find((e) => e.id === payment.enrollment_id);
    if (!enrollment) return null;
    const course = store.courses.find((c) => c.id === enrollment.course_id);
    const cohort = store.cohorts.find((c) => c.id === enrollment.cohort_id);
    if (!course || !cohort) return null;
    return {
      payment: { ...payment },
      enrollment: { ...enrollment },
      course: { ...course },
      cohort: { ...cohort },
    };
  });
}

export async function getStudentEnrollments(email: string): Promise<{
  enrollment: EnrollmentRecord;
  course: CourseRecord;
  cohort: CohortRecord;
  payment: PaymentRecord | null;
  withdrawal: WithdrawalRecord | null;
  messages: ChannelMessageRecord[];
}[]> {
  return withStoreLock((store) => {
    releaseExpiredHoldsInStore(store);
    const normalized = email.trim().toLowerCase();
    return store.enrollments
      .filter((e) => e.student_email === normalized)
      .map((enrollment) => {
        const course = store.courses.find((c) => c.id === enrollment.course_id)!;
        const cohort = store.cohorts.find((c) => c.id === enrollment.cohort_id)!;
        const payment =
          store.payments.find((p) => p.enrollment_id === enrollment.id) ?? null;
        const withdrawal =
          store.withdrawals.find((w) => w.enrollment_id === enrollment.id) ?? null;
        const messages =
          enrollment.status === "ACTIVA"
            ? store.channelMessages.filter((m) => m.cohort_id === cohort.id)
            : [];
        return {
          enrollment: { ...enrollment },
          course: { ...course },
          cohort: { ...cohort },
          payment: payment ? { ...payment } : null,
          withdrawal: withdrawal ? { ...withdrawal } : null,
          messages,
        };
      })
      .filter((row) => Boolean(row.course && row.cohort));
  });
}

export async function postCohortChannelMessage(params: {
  cohortId: string;
  authorEmail: string;
  authorName: string;
  authorRole: string;
  body: string;
}): Promise<ChannelMessageRecord> {
  return withStoreLock((store) => {
    const msg: ChannelMessageRecord = {
      id: randomUUID(),
      cohort_id: params.cohortId,
      author_email: params.authorEmail.toLowerCase(),
      author_name: params.authorName,
      author_role: params.authorRole,
      body: params.body.trim(),
      created_at: new Date().toISOString(),
    };
    store.channelMessages.push(msg);
    return msg;
  });
}

export async function requestEnrollmentWithdrawal(params: {
  enrollmentId: string;
  requesterEmail: string;
  reason?: string;
}): Promise<
  | {
      ok: true;
      withdrawal: WithdrawalRecord;
      autoRefunded: boolean;
    }
  | { ok: false; status: number; error: string }
> {
  return withStoreLock(async (store) => {
    const now = new Date();
    const enrollment = store.enrollments.find((e) => e.id === params.enrollmentId);
    if (!enrollment) {
      return { ok: false, status: 404, error: "Matrícula no encontrada." };
    }
    if (enrollment.student_email !== params.requesterEmail.toLowerCase()) {
      return { ok: false, status: 403, error: "No tienes permiso sobre esta matrícula." };
    }
    if (enrollment.status !== "ACTIVA") {
      return {
        ok: false,
        status: 422,
        error: "Solo se puede desistir de una matrícula activa.",
      };
    }

    const existing = store.withdrawals.find((w) => w.enrollment_id === enrollment.id);
    if (existing) {
      return { ok: true, withdrawal: existing, autoRefunded: existing.status === "reembolsado" };
    }

    const cohort = store.cohorts.find((c) => c.id === enrollment.cohort_id);
    const course = store.courses.find((c) => c.id === enrollment.course_id);
    const payment = store.payments.find((p) => p.enrollment_id === enrollment.id);

    if (!cohort || !course || !payment) {
      return { ok: false, status: 422, error: "Faltan datos de cohorte o pago." };
    }

    const calc = calculateWithdrawalRefund({
      amountCents: payment.amount_cents,
      cohortStartDate: cohort.start_date,
      totalSessions: cohort.total_sessions,
      sessionsDelivered: cohort.sessions_delivered,
      now,
    });

    const withdrawal: WithdrawalRecord = {
      id: randomUUID(),
      enrollment_id: enrollment.id,
      requested_at: now.toISOString(),
      ack_sent_at: now.toISOString(),
      reason: params.reason?.trim() || null,
      refund_amount_cents: calc.refundAmountCents,
      sessions_total: cohort.total_sessions,
      sessions_delivered: cohort.sessions_delivered,
      sessions_remaining: calc.sessionsRemaining,
      status: calc.beforeStart ? "reembolsado" : "pendiente",
      processed_by: calc.beforeStart ? "sistema_automatico" : null,
      processed_at: calc.beforeStart ? now.toISOString() : null,
      stripe_refund_id: calc.beforeStart ? `re_auto_${Date.now()}` : null,
    };

    store.withdrawals.unshift(withdrawal);

    await queueAndSendEmailInStore(store, {
      uniqueKey: `m04:${withdrawal.id}`,
      templateKey: "M-04",
      recipientEmail: enrollment.student_email,
      payload: {
        nombre: enrollment.student_name,
        curso: course.title,
        fecha_hora: formatLocalizedDate(now.toISOString(), cohort.timezone, true),
      },
    });

    if (calc.beforeStart) {
      enrollment.status = "BAJA";
      enrollment.withdrawn_at = now.toISOString();
      enrollment.updated_at = now.toISOString();
      cohort.seats_confirmed = Math.max(0, cohort.seats_confirmed - 1);
      if (cohort.status === "completa") cohort.status = "abierta";

      payment.refunded_cents = calc.refundAmountCents;
      payment.status = "REEMBOLSADO";
      payment.refund_reason = "Desistimiento antes del inicio de la cohorte";
      payment.updated_at = now.toISOString();

      await queueAndSendEmailInStore(store, {
        uniqueKey: `m05:${withdrawal.id}`,
        templateKey: "M-05",
        recipientEmail: enrollment.student_email,
        payload: {
          nombre: enrollment.student_name,
          curso: course.title,
          importe_reembolso: formatCents(calc.refundAmountCents, payment.currency).replace(/\s*[€$].*$/, ""),
          moneda: payment.currency,
          detalle_calculo: calc.detailText,
        },
      });

      appendAudit(store, {
        actorEmail: enrollment.student_email,
        actorRole: "alumno",
        action: "withdrawal_auto_refund",
        entityType: "withdrawal",
        entityId: withdrawal.id,
        reason: params.reason ?? "Desistimiento antes del inicio",
        metadata: { refundAmountCents: calc.refundAmountCents },
      });
    } else {
      appendAudit(store, {
        actorEmail: enrollment.student_email,
        actorRole: "alumno",
        action: "withdrawal_requested",
        entityType: "withdrawal",
        entityId: withdrawal.id,
        reason: params.reason ?? "Desistimiento en curso",
        metadata: { refundAmountCents: calc.refundAmountCents },
      });
    }

    return { ok: true, withdrawal, autoRefunded: calc.beforeStart };
  });
}

export async function addWaitlistEntry(params: {
  cohortId: string;
  courseId: number;
  name: string;
  email: string;
}): Promise<{ ok: true; entry: WaitlistRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const email = params.email.trim().toLowerCase();
    const course = store.courses.find((c) => c.id === params.courseId);
    const existing = store.waitlistEntries.find(
      (w) => w.cohort_id === params.cohortId && w.email === email
    );
    if (existing) {
      return { ok: true, entry: existing };
    }

    const entry: WaitlistRecord = {
      id: randomUUID(),
      cohort_id: params.cohortId,
      course_id: params.courseId,
      email,
      name: params.name.trim(),
      status: "esperando",
      notified_at: null,
      created_at: new Date().toISOString(),
    };
    store.waitlistEntries.push(entry);

    await queueAndSendEmailInStore(store, {
      uniqueKey: `l01:${entry.cohort_id}:${email}`,
      templateKey: "L-01",
      recipientEmail: email,
      payload: {
        nombre: entry.name,
        curso: course?.title ?? "Curso",
      },
    });

    return { ok: true, entry };
  });
}

export async function createSupportRequest(params: {
  name: string;
  email: string;
  category: SupportCategory;
  message: string;
}): Promise<SupportRequestRecord> {
  return withStoreLock(async (store) => {
    const now = new Date();
    const priority: SupportPriority =
      params.category === "pago" ||
      params.category === "reembolso_cancelacion" ||
      params.category === "privacidad" ||
      params.category === "reclamacion"
        ? "alta"
        : "normal";

    const ticketCode = `SUP-${now.getUTCFullYear()}-${String(store.supportRequests.length + 1).padStart(4, "0")}`;
    const record: SupportRequestRecord = {
      id: randomUUID(),
      ticket_code: ticketCode,
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      category: params.category,
      priority,
      status: "abierto",
      message: params.message.trim(),
      assigned_to:
        priority === "alta" ? LEGAL_INFO.emailAdmin : LEGAL_INFO.email,
      internal_notes: null,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
    };

    store.supportRequests.unshift(record);

    await queueAndSendEmailInStore(store, {
      uniqueKey: `t01:${record.id}`,
      templateKey: "T-01",
      recipientEmail: record.email,
      payload: {
        nombre: record.name,
        ticket_id: record.ticket_code,
        categoria: record.category,
      },
    });

    return record;
  });
}

export async function createCollaboratorApplication(params: {
  userId: string | null;
  email: string;
  fullName: string;
  country: string;
  timezone: string;
  role: ApplicationRecord["role"];
  weeklyAvailability: string;
  startDateFrom: string;
  relatedExperience: string;
  summary: string;
  portfolioUrl: string;
  languages: string;
  answers: Record<string, string>;
  marketingOptIn: boolean;
  ipHash: string;
}): Promise<ApplicationRecord> {
  return withStoreLock(async (store) => {
    const now = new Date().toISOString();
    const privacyMeta = getLegalDocMeta("privacidad");
    const app: ApplicationRecord = {
      id: randomUUID(),
      user_id: params.userId,
      email: params.email.trim().toLowerCase(),
      full_name: params.fullName.trim(),
      country: params.country.trim(),
      timezone: params.timezone.trim(),
      role: params.role,
      weekly_availability: params.weeklyAvailability.trim(),
      start_date_from: params.startDateFrom.trim(),
      related_experience: params.relatedExperience.trim(),
      summary: params.summary.trim(),
      portfolio_url: params.portfolioUrl.trim() || null,
      languages: params.languages.trim(),
      answers: params.answers,
      status: "recibida",
      reviewer_email: null,
      privacy_version: privacyMeta?.version ?? "2.0",
      created_at: now,
      updated_at: now,
    };

    store.applications.unshift(app);

    store.legalAcceptances.push({
      id: randomUUID(),
      enrollment_id: null,
      application_id: app.id,
      document_slug: "privacidad",
      document_version: privacyMeta?.version ?? "2.0",
      accepted_at: now,
      accepted_by: "candidato",
      acceptor_email: app.email,
      ip_hash: params.ipHash,
    });

    if (params.marketingOptIn) {
      store.marketingConsents.push({
        id: randomUUID(),
        email: app.email,
        granted_at: now,
        revoked_at: null,
        origin: "postula",
      });
    }

    await queueAndSendEmailInStore(store, {
      uniqueKey: `p01:${app.id}`,
      templateKey: "P-01",
      recipientEmail: app.email,
      payload: {
        nombre: app.full_name,
        area: app.role,
      },
    });

    return app;
  });
}

export async function resolveUserRoles(email: string): Promise<UserRole[]> {
  const normalized = email.trim().toLowerCase();
  const envRoles = getEnvRolesForEmail(normalized);
  return withStoreLock((store) => {
    const dbRoles = store.userRoles
      .filter((r) => r.email === normalized && !r.revoked_at)
      .map((r) => r.role);
    return Array.from(new Set([...envRoles, ...dbRoles]));
  });
}

export async function getAdminSnapshot(): Promise<{
  courses: CourseRecord[];
  cohorts: CohortRecord[];
  enrollments: EnrollmentRecord[];
  payments: PaymentRecord[];
  withdrawals: WithdrawalRecord[];
  waitlistEntries: WaitlistRecord[];
  supportRequests: SupportRequestRecord[];
  applications: ApplicationRecord[];
  emailOutbox: EmailOutboxRecord[];
  auditLogs: AuditLogRecord[];
  invoices: StoreData["invoices"];
}> {
  return withStoreLock((store) => {
    releaseExpiredHoldsInStore(store);
    return {
      courses: structuredClone(store.courses),
      cohorts: structuredClone(store.cohorts),
      enrollments: structuredClone(store.enrollments),
      payments: structuredClone(store.payments),
      withdrawals: structuredClone(store.withdrawals),
      waitlistEntries: structuredClone(store.waitlistEntries),
      supportRequests: structuredClone(store.supportRequests),
      applications: structuredClone(store.applications),
      emailOutbox: structuredClone(store.emailOutbox),
      auditLogs: structuredClone(store.auditLogs),
      invoices: structuredClone(store.invoices),
    };
  });
}

export async function approveWithdrawalInAdmin(params: {
  withdrawalId: string;
  actorEmail: string;
  actorRole: string;
  stripeRefundId: string;
}): Promise<{ ok: true; withdrawal: WithdrawalRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const now = new Date();
    const w = store.withdrawals.find((item) => item.id === params.withdrawalId);
    if (!w) return { ok: false, error: "Desistimiento no encontrado." };
    if (w.status === "reembolsado") {
      return { ok: true, withdrawal: w };
    }

    const enrollment = store.enrollments.find((e) => e.id === w.enrollment_id);
    const payment = store.payments.find((p) => p.enrollment_id === w.enrollment_id);
    const cohort = enrollment
      ? store.cohorts.find((c) => c.id === enrollment.cohort_id)
      : null;
    const course = enrollment
      ? store.courses.find((c) => c.id === enrollment.course_id)
      : null;

    w.status = "reembolsado";
    w.processed_by = params.actorEmail;
    w.processed_at = now.toISOString();
    w.stripe_refund_id = params.stripeRefundId;

    if (enrollment) {
      enrollment.status = "BAJA";
      enrollment.withdrawn_at = now.toISOString();
      enrollment.updated_at = now.toISOString();
    }

    if (cohort) {
      cohort.seats_confirmed = Math.max(0, cohort.seats_confirmed - 1);
      if (cohort.status === "completa") cohort.status = "abierta";
    }

    if (payment) {
      payment.refunded_cents = w.refund_amount_cents;
      payment.status =
        w.refund_amount_cents >= payment.amount_cents
          ? "REEMBOLSADO"
          : "PARCIALMENTE_REEMBOLSADO";
      payment.refund_reason = w.reason ?? "Desistimiento aprobado";
      payment.updated_at = now.toISOString();
    }

    if (enrollment && course && payment) {
      await queueAndSendEmailInStore(store, {
        uniqueKey: `m05:${w.id}`,
        templateKey: "M-05",
        recipientEmail: enrollment.student_email,
        payload: {
          nombre: enrollment.student_name,
          curso: course.title,
          importe_reembolso: formatCents(w.refund_amount_cents, payment.currency).replace(/\s*[€$].*$/, ""),
          moneda: payment.currency,
          detalle_calculo: `${w.sessions_remaining} sesiones restantes de ${w.sessions_total}.`,
        },
      });
    }

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "withdrawal_approved_refunded",
      entityType: "withdrawal",
      entityId: w.id,
      reason: w.reason,
      metadata: {
        refundAmountCents: w.refund_amount_cents,
        stripeRefundId: params.stripeRefundId,
      },
    });

    return { ok: true, withdrawal: w };
  });
}

export async function refundPaymentInAdmin(params: {
  paymentId: string;
  actorEmail: string;
  actorRole: string;
  reason: string;
  amountCents: number;
  stripeRefundId: string;
}): Promise<{ ok: true; payment: PaymentRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const now = new Date();
    const payment = store.payments.find((p) => p.id === params.paymentId);
    if (!payment) return { ok: false, error: "Pago no encontrado." };
    if (params.amountCents <= 0 || params.amountCents > payment.amount_cents) {
      return { ok: false, error: "Importe de reembolso inválido." };
    }

    payment.refunded_cents = params.amountCents;
    payment.status =
      params.amountCents >= payment.amount_cents
        ? "REEMBOLSADO"
        : "PARCIALMENTE_REEMBOLSADO";
    payment.refund_reason = params.reason;
    payment.updated_at = now.toISOString();

    const enrollment = store.enrollments.find((e) => e.id === payment.enrollment_id);
    const course = enrollment
      ? store.courses.find((c) => c.id === enrollment.course_id)
      : null;

    if (enrollment && params.amountCents >= payment.amount_cents) {
      enrollment.status = "CANCELADA";
      enrollment.updated_at = now.toISOString();
      const cohort = store.cohorts.find((c) => c.id === enrollment.cohort_id);
      if (cohort) {
        cohort.seats_confirmed = Math.max(0, cohort.seats_confirmed - 1);
      }
    }

    if (enrollment && course) {
      await queueAndSendEmailInStore(store, {
        uniqueKey: `m05-manual:${payment.id}:${params.stripeRefundId}`,
        templateKey: "M-05",
        recipientEmail: enrollment.student_email,
        payload: {
          nombre: enrollment.student_name,
          curso: course.title,
          importe_reembolso: formatCents(params.amountCents, payment.currency).replace(/\s*[€$].*$/, ""),
          moneda: payment.currency,
          detalle_calculo: params.reason,
        },
      });
    }

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "payment_refunded",
      entityType: "payment",
      entityId: payment.id,
      reason: params.reason,
      metadata: {
        amountCents: params.amountCents,
        stripeRefundId: params.stripeRefundId,
      },
    });

    return { ok: true, payment };
  });
}

export async function updateCohortInAdmin(params: {
  cohortId: string;
  actorEmail: string;
  actorRole: string;
  status?: CohortStatus;
  scheduleText?: string;
  meetLink?: string;
  finalPriceCents?: number;
  maxCapacity?: number;
  sessionsDelivered?: number;
  reason?: string;
  notifyScheduleChange?: boolean;
}): Promise<{ ok: true; cohort: CohortRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const cohort = store.cohorts.find((c) => c.id === params.cohortId);
    if (!cohort) return { ok: false, error: "Cohorte no encontrada." };

    const previousSchedule = cohort.schedule_text;
    const previousStatus = cohort.status;

    if (params.status) cohort.status = params.status;
    if (params.scheduleText !== undefined) cohort.schedule_text = params.scheduleText;
    if (params.meetLink !== undefined) cohort.meet_link = params.meetLink || null;
    if (params.finalPriceCents !== undefined) cohort.final_price_cents = params.finalPriceCents;
    if (params.maxCapacity !== undefined) cohort.max_capacity = params.maxCapacity;
    if (params.sessionsDelivered !== undefined) cohort.sessions_delivered = params.sessionsDelivered;

    if (
      params.notifyScheduleChange &&
      (previousSchedule !== cohort.schedule_text || cohort.status === "cancelada")
    ) {
      const course = store.courses.find((c) => c.id === cohort.course_id);
      const activeStudents = store.enrollments.filter(
        (e) => e.cohort_id === cohort.id && e.status === "ACTIVA"
      );
      for (const st of activeStudents) {
        await queueAndSendEmailInStore(store, {
          uniqueKey: `m06:${cohort.id}:${st.id}:${Date.now()}`,
          templateKey: "M-06",
          recipientEmail: st.student_email,
          payload: {
            nombre: st.student_name,
            curso: course?.title ?? "Curso",
            cohorte: cohort.internal_name,
            descripcion_cambio:
              cohort.status === "cancelada"
                ? "Cancelación de la cohorte"
                : "Actualización de horario",
            horario_anterior: previousSchedule,
            horario_nuevo: cohort.schedule_text,
            fecha_sesion: formatLocalizedDate(cohort.start_date, cohort.timezone),
          },
        });
      }
    }

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "cohort_updated",
      entityType: "cohort",
      entityId: cohort.id,
      reason: params.reason ?? "Actualización desde panel",
      metadata: {
        previousStatus,
        newStatus: cohort.status,
        finalPriceCents: cohort.final_price_cents,
      },
    });

    return { ok: true, cohort };
  });
}

export async function retryOutboxInAdmin(params: {
  outboxId: string;
  actorEmail: string;
  actorRole: string;
}): Promise<{ ok: true; item: EmailOutboxRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const item = store.emailOutbox.find((e) => e.id === params.outboxId);
    if (!item) return { ok: false, error: "Elemento de cola no encontrado." };

    const res = await deliverEmailNow(item);
    item.attempts += 1;
    if (res.ok) {
      item.status = "enviado";
      item.provider_id = res.providerId;
      item.sent_at = new Date().toISOString();
      item.last_error = null;
    } else {
      item.status = "fallido";
      item.last_error = res.error;
    }

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "outbox_retry",
      entityType: "email_outbox",
      entityId: item.id,
      metadata: { status: item.status, attempts: item.attempts },
    });

    return { ok: true, item };
  });
}

export async function decideApplicationInAdmin(params: {
  applicationId: string;
  status: ApplicationStatus;
  actorEmail: string;
  actorRole: string;
  detailText?: string;
}): Promise<{ ok: true; application: ApplicationRecord } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const app = store.applications.find((a) => a.id === params.applicationId);
    if (!app) return { ok: false, error: "Candidatura no encontrada." };
    app.status = params.status;
    app.reviewer_email = params.actorEmail;
    app.updated_at = new Date().toISOString();

    const tplMap: Partial<Record<ApplicationStatus, EmailTemplateKey>> = {
      info_adicional: "P-02",
      entrevista: "P-03",
      aceptada: "P-04",
      no_seleccionada: "P-05",
    };
    const templateKey = tplMap[params.status];
    if (templateKey) {
      await queueAndSendEmailInStore(store, {
        uniqueKey: `app:${app.id}:${params.status}`,
        templateKey,
        recipientEmail: app.email,
        payload: {
          nombre: app.full_name,
          area: app.role,
          enlace_seguro: `${LEGAL_INFO.web}/postula`,
          fecha_caducidad: "7 días",
          fecha: "Por confirmar",
          hora: "Por confirmar",
          zona_horaria: app.timezone,
          enlace_meet: params.detailText ?? "Se enviará por correo",
        },
      });
    }

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "application_decision",
      entityType: "application",
      entityId: app.id,
      metadata: { status: params.status },
    });

    return { ok: true, application: app };
  });
}

export async function notifyNextWaitlistEntry(params: {
  cohortId: string;
  actorEmail: string;
  actorRole: string;
}): Promise<{ ok: true; notified: number } | { ok: false; error: string }> {
  return withStoreLock(async (store) => {
    const cohort = store.cohorts.find((c) => c.id === params.cohortId);
    if (!cohort) return { ok: false, error: "Cohorte no encontrada." };
    const course = store.courses.find((c) => c.id === cohort.course_id);

    const nextEntry = store.waitlistEntries.find(
      (w) => w.cohort_id === cohort.id && w.status === "esperando"
    );
    if (!nextEntry) return { ok: true, notified: 0 };

    nextEntry.status = "avisado";
    nextEntry.notified_at = new Date().toISOString();

    await queueAndSendEmailInStore(store, {
      uniqueKey: `l02:${nextEntry.id}`,
      templateKey: "L-02",
      recipientEmail: nextEntry.email,
      payload: {
        nombre: nextEntry.name,
        curso: course?.title ?? "Curso",
        cohorte: cohort.internal_name,
        fecha_inicio: formatLocalizedDate(cohort.start_date, cohort.timezone),
        enlace_matricula: `${LEGAL_INFO.web}/matricula/${course?.slug ?? ""}?cohort=${cohort.id}`,
      },
    });

    appendAudit(store, {
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: "waitlist_notify",
      entityType: "waitlist_entry",
      entityId: nextEntry.id,
      metadata: { cohortId: cohort.id },
    });

    return { ok: true, notified: 1 };
  });
}
