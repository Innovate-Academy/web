import { NextRequest } from "next/server";
import { getPaymentReturnStatus } from "@/app/lib/repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const sessionId = request.nextUrl.searchParams.get("session_id")?.trim();
  if (!sessionId) {
    return Response.json({ error: "Falta session_id." }, { status: 400 });
  }

  const data = await getPaymentReturnStatus(sessionId);
  if (!data) {
    return Response.json({ error: "Sesión de pago no encontrada." }, { status: 404 });
  }

  return Response.json({
    paymentStatus: data.payment.status,
    enrollmentStatus: data.enrollment.status,
    referenceCode: data.enrollment.reference_code,
    amountCents: data.payment.amount_cents,
    currency: data.payment.currency,
    courseTitle: data.course.title,
    courseSlug: data.course.slug,
    cohortName: data.cohort.internal_name,
    cohortStartDate: data.cohort.start_date,
    cohortTimezone: data.cohort.timezone,
    cohortOpen: data.cohort.status === "abierta",
  });
}
