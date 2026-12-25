import { NextRequest } from "next/server";
import {
  attachStripeSessionToPayment,
  getStudentEnrollments,
} from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import { createCheckoutSession } from "@/app/lib/stripe";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }

  const { id } = await context.params;
  const rows = await getStudentEnrollments(user.email);
  const found = rows.find((r) => r.enrollment.id === id);

  if (!found) {
    return Response.json({ error: "Matrícula no encontrada." }, { status: 404 });
  }
  if (found.enrollment.status !== "PENDIENTE_PAGO") {
    return Response.json(
      { error: "Esta matrícula no está pendiente de pago." },
      { status: 409 }
    );
  }
  if (!found.payment) {
    return Response.json({ error: "Registro de pago inexistente." }, { status: 404 });
  }

  const origin = process.env.NEXT_PUBLIC_APP_URL ?? request.nextUrl.origin;
  const expiresAtUnix = found.enrollment.hold_until
    ? Math.floor(new Date(found.enrollment.hold_until).getTime() / 1000)
    : Math.floor(Date.now() / 1000) + 30 * 60;

  const checkout = await createCheckoutSession({
    enrollmentId: found.enrollment.id,
    referenceCode: found.enrollment.reference_code,
    courseTitle: found.course.title,
    cohortName: found.cohort.internal_name,
    amountCents: found.payment.amount_cents,
    currency: found.payment.currency,
    customerEmail: found.enrollment.student_email,
    expiresAtUnix,
    appUrl: origin,
  });

  await attachStripeSessionToPayment({
    paymentId: found.payment.id,
    sessionId: checkout.sessionId,
  });

  return Response.json({
    sessionId: checkout.sessionId,
    checkoutUrl: checkout.checkoutUrl,
    mode: checkout.mode,
  });
}
