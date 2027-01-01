import "server-only";

import { randomUUID } from "crypto";
import { calculatePackPriceCents } from "./domain";
import type { CohortRecord, CohortStatus, CourseRecord } from "./domain";
import { withStoreLock } from "./repository";
import { crearClienteAdmin } from "./supabase-admin";

const PAGE_SIZE = 1000;

export type AdminCourseState = "abierto" | "proximamente" | "cerrado";

interface DatabaseError {
  message: string;
}

interface CourseRow {
  id: number;
  slug: string;
  title: string;
  short_description: string;
  price_cents: number;
  currency: string;
  tools: unknown;
  is_pack: boolean;
  pack_course_slugs: unknown;
  pack_discount_pct: number;
  status: string;
  duration_months: number;
  sort_order: number;
}

interface CohortRow {
  id: string;
  course_id: number;
  start_date: string;
  status: string;
  final_price_cents: number;
}

interface EnrollmentRow {
  id: string;
  user_id: string;
  course_id: number;
  student_name: string;
  student_email: string;
  status: string;
  created_at: string;
}

interface PaymentRow {
  enrollment_id: string;
  status: string;
  amount_cents: number;
  currency: string;
  refunded_cents: number;
  updated_at: string;
}

interface ProfileRow {
  email: string;
}

interface UserRoleRow {
  email: string;
  role: string;
  revoked_at: string | null;
}

export interface AdminCourseSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  priceCents: number;
  currency: string;
  tools: string[];
  isPack: boolean;
  packCourseSlugs: string[];
  packDiscountPct: number;
  publicationStatus: string;
  enrollmentState: AdminCourseState;
  startDate: string;
}

export interface AdminEnrollmentSummary {
  id: string;
  studentName: string;
  studentEmail: string;
  courseId: number;
  courseTitle: string;
  enrolledAt: string;
  enrollmentStatus: string;
  paymentStatus: string | null;
}

export interface AdminDashboardData {
  registeredStudents: number;
  activeEnrollments: number;
  revenueByCurrency: Record<string, number>;
  mostPopularCourse: string | null;
  catalog: AdminCourseSummary[];
  enrollments: AdminEnrollmentSummary[];
}

export interface AdminCatalogInput {
  title: string;
  description: string;
  priceCents: number;
  enrollmentState: AdminCourseState;
  startDate: string;
  tools: string[];
  isPack: boolean;
  packDiscountPct: number;
  packCourseSlugs: string[];
}

type ParseResult =
  | { ok: true; value: AdminCatalogInput }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asStringList(value: unknown): string[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === "string"
      ? value.split(/[,\n]/)
      : [];
  return Array.from(
    new Set(
      raw
        .map((item) => String(item).trim())
        .filter(Boolean)
        .map((item) => item.slice(0, 100))
    )
  ).slice(0, 40);
}

function asSlugs(value: unknown): string[] {
  return asStringList(value).map((slug) =>
    slug
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80)
  );
}

export function parseAdminCatalogInput(body: unknown): ParseResult {
  if (!isRecord(body)) {
    return { ok: false, error: "Los datos del curso no son válidos." };
  }

  const title = text(body.title).slice(0, 120);
  const description = text(body.description).slice(0, 1000);
  const rawPrice = String(body.priceEuros ?? "").trim().replace(",", ".");
  const price = rawPrice ? Number(rawPrice) : NaN;
  const priceCents = Number.isFinite(price) ? Math.round(price * 100) : NaN;
  const enrollmentState = text(body.enrollmentState);
  const startDate = text(body.startDate);
  const parsedStartDate = new Date(`${startDate}T12:00:00.000Z`);
  const validStartDate =
    /^\d{4}-\d{2}-\d{2}$/.test(startDate) &&
    !Number.isNaN(parsedStartDate.getTime()) &&
    parsedStartDate.toISOString().slice(0, 10) === startDate;
  const tools = asStringList(body.tools);
  const isPack = body.isPack === true;
  const packDiscountPct = Number(body.packDiscountPct);
  const packCourseSlugs = asSlugs(body.packCourseSlugs);

  if (!title) return { ok: false, error: "El título es obligatorio." };
  if (!description) {
    return { ok: false, error: "La descripción es obligatoria." };
  }
  if (!Number.isSafeInteger(priceCents) || priceCents < 0) {
    return { ok: false, error: "El precio debe ser un importe válido." };
  }
  if (
    enrollmentState !== "abierto" &&
    enrollmentState !== "proximamente" &&
    enrollmentState !== "cerrado"
  ) {
    return { ok: false, error: "Selecciona un estado de inscripción válido." };
  }
  if (
    enrollmentState !== "cerrado" &&
    validStartDate &&
    parsedStartDate.getTime() <= Date.now()
  ) {
    return {
      ok: false,
      error: "La fecha de inicio debe ser futura para abrir o programar el curso.",
    };
  }
  if (!validStartDate) {
    return { ok: false, error: "Selecciona una fecha de inicio válida." };
  }
  if (
    isPack &&
    (!Number.isInteger(packDiscountPct) ||
      packDiscountPct < 1 ||
      packDiscountPct > 90)
  ) {
    return {
      ok: false,
      error: "El ahorro de un pack debe estar entre 1 % y 90 %.",
    };
  }
  if (isPack && packCourseSlugs.length < 2) {
    return {
      ok: false,
      error: "Un pack debe incluir al menos dos cursos individuales.",
    };
  }

  return {
    ok: true,
    value: {
      title,
      description,
      priceCents,
      enrollmentState,
      startDate,
      tools,
      isPack,
      packDiscountPct: isPack ? packDiscountPct : 0,
      packCourseSlugs: isPack ? packCourseSlugs : [],
    },
  };
}

function rowStrings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.map((item) => String(item)).filter(Boolean)
    : [];
}

async function fetchAllPages<T>(
  getPage: (
    start: number,
    end: number
  ) => Promise<{ data: T[] | null; error: DatabaseError | null }>
): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; ; start += PAGE_SIZE) {
    const { data, error } = await getPage(start, start + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const page = data ?? [];
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

function stateForCohort(status: string | undefined): AdminCourseState {
  if (status === "abierta") return "abierto";
  if (status === "programada" || status === "borrador") {
    return "proximamente";
  }
  return "cerrado";
}

function enrollmentStateToCohortStatus(
  state: AdminCourseState
): CohortStatus {
  if (state === "abierto") return "abierta";
  if (state === "proximamente") return "programada";
  return "cerrada";
}

function primaryCohort(cohorts: CohortRow[], courseId: number) {
  const related = cohorts
    .filter((cohort) => cohort.course_id === courseId)
    .sort((a, b) => a.start_date.localeCompare(b.start_date));
  const now = Date.now();
  return (
    related.find((cohort) => new Date(cohort.start_date).getTime() >= now) ??
    (related.length > 0 ? related[related.length - 1] : null) ??
    null
  );
}

function packPrice(
  course: CourseRow,
  basePrices: Map<string, number>
): number {
  if (!course.is_pack) return Number(course.price_cents) || 0;
  const prices = rowStrings(course.pack_course_slugs)
    .map((slug) => basePrices.get(slug))
    .filter((price): price is number => price !== undefined);
  return prices.length
    ? calculatePackPriceCents(prices, Number(course.pack_discount_pct) || 15)
    : Number(course.price_cents) || 0;
}

function buildAdminDashboardData(
  courses: CourseRow[],
  cohorts: CohortRow[],
  enrollments: EnrollmentRow[],
  payments: PaymentRow[],
  profiles: ProfileRow[],
  roles: UserRoleRow[]
): AdminDashboardData {
  const basePrices = new Map(
    courses
      .filter((course) => !course.is_pack)
      .map((course) => [course.slug, Number(course.price_cents) || 0])
  );
  const courseById = new Map(courses.map((course) => [course.id, course]));
  const courseSummaries = courses.map((course) => {
    const cohort = primaryCohort(cohorts, course.id);
    return {
      id: course.id,
      slug: course.slug,
      title: course.title,
      description: course.short_description,
      priceCents: packPrice(course, basePrices),
      currency: course.currency || "EUR",
      tools: rowStrings(course.tools),
      isPack: course.is_pack,
      packCourseSlugs: rowStrings(course.pack_course_slugs),
      packDiscountPct: Number(course.pack_discount_pct) || 0,
      publicationStatus: course.status,
      enrollmentState: stateForCohort(cohort?.status),
      startDate: cohort?.start_date?.slice(0, 10) ?? "",
    } satisfies AdminCourseSummary;
  });

  const latestPaymentByEnrollment = new Map<string, PaymentRow>();
  for (const payment of payments) {
    if (!latestPaymentByEnrollment.has(payment.enrollment_id)) {
      latestPaymentByEnrollment.set(payment.enrollment_id, payment);
    }
  }

  const activeEnrollments = enrollments.filter(
    (enrollment) => enrollment.status === "ACTIVA"
  );
  const activeCountByCourse = new Map<number, number>();
  for (const enrollment of activeEnrollments) {
    activeCountByCourse.set(
      enrollment.course_id,
      (activeCountByCourse.get(enrollment.course_id) ?? 0) + 1
    );
  }
  const mostPopular = Array.from(activeCountByCourse.entries()).sort(
    (a, b) => b[1] - a[1]
  )[0];

  const revenueByCurrency: Record<string, number> = {};
  for (const payment of payments) {
    if (
      payment.status !== "PAGADO" &&
      payment.status !== "PARCIALMENTE_REEMBOLSADO"
    ) {
      continue;
    }
    const currency = (payment.currency || "EUR").toUpperCase();
    revenueByCurrency[currency] =
      (revenueByCurrency[currency] ?? 0) +
      Math.max(0, Number(payment.amount_cents) - Number(payment.refunded_cents || 0));
  }

  const internalRoles = new Set([
    "direccion",
    "administracion",
    "profesor",
    "soporte",
    "marketing",
    "desarrollo",
  ]);
  const internalEmails = new Set(
    roles
      .filter((role) => internalRoles.has(role.role))
      .map((role) => role.email.trim().toLowerCase())
  );
  const registeredEmails = new Set<string>();
  for (const profile of profiles) {
    const email = profile.email.trim().toLowerCase();
    if (email && !internalEmails.has(email)) registeredEmails.add(email);
  }
  for (const enrollment of enrollments) {
    const email = enrollment.student_email.trim().toLowerCase();
    if (email && !internalEmails.has(email)) registeredEmails.add(email);
  }

  return {
    registeredStudents: registeredEmails.size,
    activeEnrollments: activeEnrollments.length,
    revenueByCurrency,
    mostPopularCourse: mostPopular
      ? courseById.get(mostPopular[0])?.title ?? null
      : null,
    catalog: courseSummaries,
    enrollments: enrollments.map((enrollment) => ({
      id: enrollment.id,
      studentName: enrollment.student_name,
      studentEmail: enrollment.student_email,
      courseId: enrollment.course_id,
      courseTitle:
        courseById.get(enrollment.course_id)?.title ?? "Curso no disponible",
      enrolledAt: enrollment.created_at,
      enrollmentStatus: enrollment.status,
      paymentStatus:
        latestPaymentByEnrollment.get(enrollment.id)?.status ?? null,
    })),
  };
}

function localCatalogEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    !(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim()
  );
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  if (localCatalogEnabled()) {
    return withStoreLock((store) =>
      buildAdminDashboardData(
        store.courses.map((course) => ({
          id: course.id,
          slug: course.slug,
          title: course.title,
          short_description: course.short_description,
          price_cents: course.price_cents,
          currency: course.currency,
          tools: course.tools,
          is_pack: course.is_pack,
          pack_course_slugs: course.pack_course_slugs,
          pack_discount_pct: course.pack_discount_pct,
          status: course.status,
          duration_months: course.duration_months,
          sort_order: course.sort_order,
        })),
        store.cohorts.map((cohort) => ({
          id: cohort.id,
          course_id: cohort.course_id,
          start_date: cohort.start_date,
          status: cohort.status,
          final_price_cents: cohort.final_price_cents,
        })),
        store.enrollments.map((enrollment) => ({
          id: enrollment.id,
          user_id: enrollment.user_id,
          course_id: enrollment.course_id,
          student_name: enrollment.student_name,
          student_email: enrollment.student_email,
          status: enrollment.status,
          created_at: enrollment.created_at,
        })),
        store.payments.map((payment) => ({
          enrollment_id: payment.enrollment_id,
          status: payment.status,
          amount_cents: payment.amount_cents,
          currency: payment.currency,
          refunded_cents: payment.refunded_cents,
          updated_at: payment.updated_at,
        })),
        [],
        store.userRoles
          .filter((role) => !role.revoked_at)
          .map((role) => ({
            email: role.email,
            role: role.role,
            revoked_at: role.revoked_at,
          }))
      )
    );
  }

  const supabase = crearClienteAdmin();
  const [courses, cohorts, enrollments, payments, profiles, roles] =
    await Promise.all([
      fetchAllPages<CourseRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("courses")
          .select("*")
          .order("sort_order", { ascending: true })
          .range(start, end);
        return { data: data as CourseRow[] | null, error };
      }),
      fetchAllPages<CohortRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("cohorts")
          .select("id,course_id,start_date,status,final_price_cents")
          .order("start_date", { ascending: true })
          .range(start, end);
        return { data: data as CohortRow[] | null, error };
      }),
      fetchAllPages<EnrollmentRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("enrollments")
          .select("id,user_id,course_id,student_name,student_email,status,created_at")
          .order("created_at", { ascending: false })
          .range(start, end);
        return { data: data as EnrollmentRow[] | null, error };
      }),
      fetchAllPages<PaymentRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("payments")
          .select("enrollment_id,status,amount_cents,currency,refunded_cents,updated_at")
          .order("updated_at", { ascending: false })
          .range(start, end);
        return { data: data as PaymentRow[] | null, error };
      }),
      fetchAllPages<ProfileRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("profiles")
          .select("email")
          .order("email", { ascending: true })
          .range(start, end);
        return { data: data as ProfileRow[] | null, error };
      }),
      fetchAllPages<UserRoleRow>(async (start, end) => {
        const { data, error } = await supabase
          .from("user_roles")
          .select("email,role,revoked_at")
          .is("revoked_at", null)
          .range(start, end);
        return { data: data as UserRoleRow[] | null, error };
      }),
    ]);

  return buildAdminDashboardData(
    courses,
    cohorts,
    enrollments,
    payments,
    profiles,
    roles
  );
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function dateToIso(date: string): string {
  return new Date(`${date}T12:00:00.000Z`).toISOString();
}

function makeCohortData(
  courseId: number,
  input: AdminCatalogInput,
  priceCents: number,
  durationMonths: number
) {
  const start = new Date(dateToIso(input.startDate));
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + Math.max(1, durationMonths));
  return {
    course_id: courseId,
    internal_name: "Próxima cohorte",
    start_date: start.toISOString(),
    end_date: end.toISOString(),
    timezone: "Europe/Madrid",
    schedule_text: "Horario por confirmar",
    total_sessions: Math.max(4, durationMonths * 4),
    sessions_delivered: 0,
    max_capacity: 15,
    min_students: 4,
    seats_reserved: 0,
    seats_confirmed: 0,
    teacher_email: null,
    teacher_name: null,
    status: enrollmentStateToCohortStatus(input.enrollmentState),
    meet_link: null,
    calendar_event_id: null,
    classroom_url: null,
    final_price_cents: priceCents,
    enrollment_close_at: null,
  };
}

async function resolvePrice(
  input: AdminCatalogInput
): Promise<number> {
  if (!input.isPack) return input.priceCents;
  if (localCatalogEnabled()) {
    return withStoreLock((store) => {
      const selected = store.courses.filter((course) =>
        input.packCourseSlugs.includes(course.slug)
      );
      if (
        selected.length !== input.packCourseSlugs.length ||
        selected.some((course) => course.is_pack)
      ) {
        throw new Error("Selecciona cursos individuales existentes para el pack.");
      }
      return calculatePackPriceCents(
        selected.map((course) => Number(course.price_cents)),
        input.packDiscountPct
      );
    });
  }

  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("courses")
    .select("slug,price_cents,is_pack")
    .in("slug", input.packCourseSlugs);
  if (error) throw new Error(error.message);
  const selected = (data ?? []) as {
    slug: string;
    price_cents: number;
    is_pack: boolean;
  }[];
  if (
    selected.length !== input.packCourseSlugs.length ||
    selected.some((course) => course.is_pack)
  ) {
    throw new Error("Selecciona cursos individuales existentes para el pack.");
  }
  return calculatePackPriceCents(
    selected.map((course) => Number(course.price_cents)),
    input.packDiscountPct
  );
}

async function uniqueSlug(title: string): Promise<string> {
  const supabase = crearClienteAdmin();
  const base = slugify(title);
  if (!base) throw new Error("El título no genera una URL válida.");
  for (let suffix = 1; suffix <= 100; suffix += 1) {
    const slug = suffix === 1 ? base : `${base}-${suffix}`;
    const { data, error } = await supabase
      .from("courses")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return slug;
  }
  throw new Error("No se pudo generar una URL única para el curso.");
}

export async function createAdminCatalogCourse(
  input: AdminCatalogInput
): Promise<number> {
  const priceCents = await resolvePrice(input);
  if (localCatalogEnabled()) {
    return withStoreLock((store) => {
      const base = slugify(input.title);
      if (!base) throw new Error("El título no genera una URL válida.");
      let slug = base;
      for (let suffix = 2; store.courses.some((course) => course.slug === slug); suffix += 1) {
        slug = `${base}-${suffix}`;
      }

      const now = new Date().toISOString();
      const id =
        Math.max(0, ...store.courses.map((course) => course.id)) + 1;
      const course = {
        id,
        slug,
        title: input.title,
        short_description: input.description,
        long_description: input.description,
        area: input.isPack ? "Packs" : "Programación",
        level: "Inicial",
        requirements: "Ordenador y conexión a internet.",
        objectives: input.description,
        syllabus: [],
        duration_months: 2,
        duration_label: "2 meses",
        modality: "En directo por Google Meet",
        tools: input.tools,
        deliverables: [
          "Proyecto final",
          "Certificado propio de Innovate Academy (no oficial)",
        ],
        price_cents: priceCents,
        currency: "EUR",
        tax_rate_bps: 2100,
        tax_included: true,
        status: "publicado",
        image_url: null,
        seo_title: null,
        seo_description: null,
        published_at: now,
        content_version: 1,
        sort_order:
          Math.max(-1, ...store.courses.map((item) => item.sort_order)) + 1,
        is_pack: input.isPack,
        pack_course_slugs: input.isPack ? input.packCourseSlugs : [],
        pack_discount_pct: input.isPack ? input.packDiscountPct : 0,
      } satisfies CourseRecord;
      store.courses.push(course);

      const cohort = makeCohortData(id, input, priceCents, 2);
      store.cohorts.push({
        ...cohort,
        id: randomUUID(),
        teacher_email: "",
        teacher_name: "",
      } satisfies CohortRecord);
      return id;
    });
  }

  const supabase = crearClienteAdmin();
  const slug = await uniqueSlug(input.title);
  const { data: lastCourse, error: orderError } = await supabase
    .from("courses")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (orderError) throw new Error(orderError.message);

  const { data, error } = await supabase
    .from("courses")
    .insert({
      slug,
      title: input.title,
      short_description: input.description,
      long_description: input.description,
      area: input.isPack ? "Packs" : "Programación",
      level: "Inicial",
      requirements: "Ordenador y conexión a internet.",
      objectives: input.description,
      syllabus: [],
      duration_months: 2,
      duration_label: "2 meses",
      modality: "En directo por Google Meet",
      tools: input.tools,
      deliverables: [
        "Proyecto final",
        "Certificado propio de Innovate Academy (no oficial)",
      ],
      price_cents: priceCents,
      currency: "EUR",
      tax_rate_bps: 2100,
      tax_included: true,
      status: "publicado",
      published_at: new Date().toISOString(),
      content_version: 1,
      sort_order: Number(lastCourse?.sort_order ?? -1) + 1,
      is_pack: input.isPack,
      pack_course_slugs: input.packCourseSlugs,
      pack_discount_pct: input.packDiscountPct || 15,
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  const { error: cohortError } = await supabase
    .from("cohorts")
    .insert(makeCohortData(Number(data.id), input, priceCents, 2));
  if (cohortError) {
    const { error: rollbackError } = await supabase
      .from("courses")
      .delete()
      .eq("id", Number(data.id));
    if (rollbackError) {
      throw new Error(
        `No se pudo crear la cohorte (${cohortError.message}) ni revertir el curso (${rollbackError.message}).`
      );
    }
    throw new Error(`No se pudo crear la cohorte: ${cohortError.message}`);
  }
  return Number(data.id);
}

async function synchronizePackPrices(updatedSlug: string): Promise<void> {
  const supabase = crearClienteAdmin();
  const { data, error } = await supabase
    .from("courses")
    .select("id,slug,price_cents,is_pack,pack_course_slugs,pack_discount_pct");
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as {
    id: number;
    slug: string;
    price_cents: number;
    is_pack: boolean;
    pack_course_slugs: unknown;
    pack_discount_pct: number;
  }[];
  const prices = new Map(
    rows
      .filter((course) => !course.is_pack)
      .map((course) => [course.slug, Number(course.price_cents)])
  );
  const affected = rows.filter(
    (course) =>
      course.is_pack && rowStrings(course.pack_course_slugs).includes(updatedSlug)
  );
  for (const pack of affected) {
    const amount = calculatePackPriceCents(
      rowStrings(pack.pack_course_slugs)
        .map((slug) => prices.get(slug))
        .filter((value): value is number => value !== undefined),
      Number(pack.pack_discount_pct) || 15
    );
    const { error: updateError } = await supabase
      .from("courses")
      .update({ price_cents: amount })
      .eq("id", pack.id);
    if (updateError) throw new Error(updateError.message);
    const { error: cohortError } = await supabase
      .from("cohorts")
      .update({ final_price_cents: amount })
      .eq("course_id", pack.id);
    if (cohortError) throw new Error(cohortError.message);
  }
}

function synchronizeLocalPackPrices(
  courses: CourseRecord[],
  cohorts: CohortRecord[],
  updatedSlug: string
): void {
  const prices = new Map(
    courses
      .filter((course) => !course.is_pack)
      .map((course) => [course.slug, course.price_cents])
  );
  for (const pack of courses) {
    if (!pack.is_pack || !pack.pack_course_slugs.includes(updatedSlug)) continue;
    const amount = calculatePackPriceCents(
      pack.pack_course_slugs
        .map((slug) => prices.get(slug))
        .filter((price): price is number => price !== undefined),
      pack.pack_discount_pct || 15
    );
    pack.price_cents = amount;
    for (const cohort of cohorts) {
      if (cohort.course_id === pack.id) cohort.final_price_cents = amount;
    }
  }
}

export async function updateAdminCatalogCourse(
  id: number,
  input: AdminCatalogInput
): Promise<void> {
  const priceCents = await resolvePrice(input);
  if (localCatalogEnabled()) {
    await withStoreLock((store) => {
      const course = store.courses.find((item) => item.id === id);
      if (!course) throw new Error("No se encontró el curso.");
      if (course.is_pack !== input.isPack) {
        throw new Error("No se puede cambiar el tipo de curso después de crearlo.");
      }

      course.title = input.title;
      course.short_description = input.description;
      course.long_description = input.description;
      course.objectives = input.description;
      course.tools = [...input.tools];
      course.price_cents = priceCents;
      course.pack_course_slugs = input.isPack ? [...input.packCourseSlugs] : [];
      course.pack_discount_pct = input.isPack ? input.packDiscountPct : 0;
      course.content_version += 1;

      const related = store.cohorts
        .filter((cohort) => cohort.course_id === id)
        .sort((a, b) => a.start_date.localeCompare(b.start_date));
      const now = Date.now();
      const target =
        related.find((cohort) => new Date(cohort.start_date).getTime() >= now) ??
        related.at(-1);
      if (target) {
        const updatedStart = new Date(dateToIso(input.startDate));
        const updatedEnd = new Date(updatedStart);
        updatedEnd.setUTCMonth(
          updatedEnd.getUTCMonth() + Math.max(1, course.duration_months)
        );
        target.start_date = updatedStart.toISOString();
        target.end_date = updatedEnd.toISOString();
        target.status = enrollmentStateToCohortStatus(input.enrollmentState);
        target.final_price_cents = priceCents;
      } else {
        const cohort = makeCohortData(
          id,
          input,
          priceCents,
          course.duration_months
        );
        store.cohorts.push({
          ...cohort,
          id: randomUUID(),
          teacher_email: "",
          teacher_name: "",
        } satisfies CohortRecord);
      }

      if (!input.isPack) {
        synchronizeLocalPackPrices(store.courses, store.cohorts, course.slug);
      }
    });
    return;
  }

  const supabase = crearClienteAdmin();
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id,slug,is_pack,duration_months,content_version")
    .eq("id", id)
    .maybeSingle();
  if (courseError) throw new Error(courseError.message);
  if (!course) throw new Error("No se encontró el curso.");
  if (course.is_pack !== input.isPack) {
    throw new Error("No se puede cambiar el tipo de curso después de crearlo.");
  }

  const { error } = await supabase
    .from("courses")
    .update({
      title: input.title,
      short_description: input.description,
      tools: input.tools,
      price_cents: priceCents,
      pack_course_slugs: input.packCourseSlugs,
      pack_discount_pct: input.packDiscountPct || 15,
      content_version: Number(course.content_version ?? 1) + 1,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);

  const { data: cohorts, error: cohortReadError } = await supabase
    .from("cohorts")
    .select("id,start_date")
    .eq("course_id", id)
    .order("start_date", { ascending: true });
  if (cohortReadError) throw new Error(cohortReadError.message);
  const now = Date.now();
  const rows = (cohorts ?? []) as { id: string; start_date: string }[];
  const target =
    rows.find((cohort) => new Date(cohort.start_date).getTime() >= now) ??
    rows.at(-1);
  if (target) {
    const updatedStart = new Date(dateToIso(input.startDate));
    const updatedEnd = new Date(updatedStart);
    updatedEnd.setUTCMonth(
      updatedEnd.getUTCMonth() + Math.max(1, Number(course.duration_months) || 2)
    );
    const { error: updateCohortError } = await supabase
      .from("cohorts")
      .update({
        start_date: updatedStart.toISOString(),
        end_date: updatedEnd.toISOString(),
        status: enrollmentStateToCohortStatus(input.enrollmentState),
        final_price_cents: priceCents,
        updated_at: new Date().toISOString(),
      })
      .eq("id", target.id);
    if (updateCohortError) throw new Error(updateCohortError.message);
  } else {
    const { error: insertCohortError } = await supabase
      .from("cohorts")
      .insert(
        makeCohortData(
          id,
          input,
          priceCents,
          Number(course.duration_months) || 2
        )
      );
    if (insertCohortError) throw new Error(insertCohortError.message);
  }

  if (!input.isPack) await synchronizePackPrices(course.slug);
}

export async function archiveAdminCatalogCourse(id: number): Promise<void> {
  if (localCatalogEnabled()) {
    await withStoreLock((store) => {
      const course = store.courses.find((item) => item.id === id);
      if (!course) throw new Error("No se encontró el curso.");
      if (!course.is_pack) {
        const dependentPack = store.courses.find(
          (pack) =>
            pack.is_pack &&
            pack.status === "publicado" &&
            pack.pack_course_slugs.includes(course.slug)
        );
        if (dependentPack) {
          throw new Error(
            `No se puede archivar: el curso está incluido en el pack «${dependentPack.title}».`
          );
        }
      }
      course.status = "archivado";
    });
    return;
  }

  const supabase = crearClienteAdmin();
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select("id,slug,is_pack")
    .eq("id", id)
    .maybeSingle();
  if (courseError) throw new Error(courseError.message);
  if (!course) throw new Error("No se encontró el curso.");

  if (!course.is_pack) {
    const { data: packs, error: packsError } = await supabase
      .from("courses")
      .select("title,pack_course_slugs")
      .eq("is_pack", true)
      .eq("status", "publicado");
    if (packsError) throw new Error(packsError.message);
    const dependentPack = (packs ?? []).find((pack) =>
      rowStrings(pack.pack_course_slugs).includes(course.slug)
    );
    if (dependentPack) {
      throw new Error(
        `No se puede archivar: el curso está incluido en el pack «${dependentPack.title}».`
      );
    }
  }

  const { error } = await supabase
    .from("courses")
    .update({ status: "archivado" })
    .eq("id", id);
  if (error) throw new Error(error.message);
}
