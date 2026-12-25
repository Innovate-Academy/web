import { NextRequest } from "next/server";
import { checkRateLimit, getClientIp, hashIpWithSalt } from "@/app/lib/rate-limit";
import {
  attachStripeSessionToPayment,
  createPendingEnrollmentWithHold,
} from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import { createCheckoutSession } from "@/app/lib/stripe";
import { enrollmentInputSchema } from "@/app/lib/validators";

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user) {
    return Response.json(
      { error: "Inicia sesión con tu cuenta web para completar la matrícula." },
      { status: 401 }
    );
  }

  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`enroll-ip:${ip}`, 15, 60_000);
  const userLimit = checkRateLimit(`enroll-user:${user.email}`, 8, 60_000);
  if (!ipLimit.allowed || !userLimit.allowed) {
    return Response.json(
      { error: "Demasiados intentos en poco tiempo. Espera unos segundos." },
      { status: 429 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "Cuerpo de solicitud inválido." }, { status: 400 });
  }

  const parsed = enrollmentInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return Response.json(
      {
        error: parsed.error.issues[0]?.message ?? "Revisa los campos del formulario.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const created = await createPendingEnrollmentWithHold({
    userId: user.id,
    courseSlug: data.courseSlug,
    cohortId: data.cohortId,
    studentName: data.studentName,
    studentEmail: data.studentEmail,
    country: data.country,
    locale: data.locale,
    priorLevel: data.priorLevel,
    hasComputerAndInternet: data.hasComputerAndInternet,
    learningGoal: data.learningGoal,
    priorKnowledge: data.priorKnowledge,
    scheduleAvailability: data.scheduleAvailability,
    previousProjectUrl: data.previousProjectUrl,
    ageBracket: data.ageBracket,
    guardian:
      data.ageBracket !== "adulto"
        ? {
            fullName: data.guardianName,
            email: data.guardianEmail,
            relation: data.guardianRelation!,
            legalRepDeclared: data.guardianLegalRepDeclared,
          }
        : undefined,
    billing: {
      requested: data.billingRequested,
      name: data.billingName,
      country: data.billingCountry,
      address: data.billingAddress,
      taxId: data.billingTaxId,
    },
    marketingOptIn: data.marketingOptIn,
    ipHash: hashIpWithSalt(ip),
  });

  if (!created.ok) {
    return Response.json(
      { error: created.error, code: created.code },
      { status: created.status }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;

  const expiresAtUnix = created.enrollment.hold_until
    ? Math.floor(new Date(created.enrollment.hold_until).getTime() / 1000)
    : Math.floor(Date.now() / 1000) + 30 * 60;

  // Si ya había una sesión de checkout abierta para esta matrícula pendiente, reutilizarla o crear nueva
  const session = await createCheckoutSession({
    enrollmentId: created.enrollment.id,
    referenceCode: created.enrollment.reference_code,
    courseTitle: created.course.title,
    cohortName: created.cohort.internal_name,
    amountCents: created.payment.amount_cents,
    currency: created.payment.currency,
    customerEmail:
      data.ageBracket !== "adulto" && data.guardianEmail
        ? data.guardianEmail
        : created.enrollment.student_email,
    expiresAtUnix,
    appUrl: origin,
  });

  await attachStripeSessionToPayment({
    paymentId: created.payment.id,
    sessionId: session.sessionId,
  });

  return Response.json(
    {
      enrollment: created.enrollment,
      paymentId: created.payment.id,
      sessionId: session.sessionId,
      checkoutUrl: session.checkoutUrl,
      mode: session.mode,
    },
    { status: 201 }
  );
}
