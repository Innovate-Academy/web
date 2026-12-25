import { requestEnrollmentWithdrawal } from "@/app/lib/repository";
import { getSession } from "@/app/lib/session";
import { withdrawalInputSchema } from "@/app/lib/validators";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getSession();
  if (!user) {
    return Response.json({ error: "No autenticado." }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = withdrawalInputSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Confirmación requerida." },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const result = await requestEnrollmentWithdrawal({
    enrollmentId: id,
    requesterEmail: user.email,
    reason: parsed.data.reason,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: result.status });
  }

  return Response.json({
    ok: true,
    withdrawal: result.withdrawal,
    autoRefunded: result.autoRefunded,
  });
}
