import { NextRequest } from "next/server";
import { signTestWebhookPayload } from "@/app/api/webhooks/stripe/route";
import { getPaymentReturnStatus } from "@/app/lib/repository";
import { isStripeConfigured } from "@/app/lib/stripe";

export async function POST(request: NextRequest) {
  if (isStripeConfigured()) {
    return Response.json(
      { error: "El simulador no está disponible cuando Stripe real está activo." },
      { status: 403 }
    );
  }

  let body: { sessionId?: string; outcome?: "paid" | "failed" | "expired" };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const sessionId = String(body.sessionId ?? "").trim();
  const outcome = body.outcome ?? "paid";
  if (!sessionId) {
    return Response.json({ error: "Falta sessionId." }, { status: 400 });
  }

  const statusData = await getPaymentReturnStatus(sessionId);
  if (!statusData) {
    return Response.json({ error: "Sesión no encontrada." }, { status: 404 });
  }

  const eventType =
    outcome === "paid"
      ? "checkout.session.completed"
      : outcome === "failed"
        ? "checkout.session.async_payment_failed"
        : "checkout.session.expired";

  const payloadObj = {
    id: `evt_sim_${sessionId}_${outcome}`,
    type: eventType,
    sessionId,
    paymentIntentId: `pi_sim_${statusData.payment.id}`,
    amountTotal: statusData.payment.amount_cents,
    currency: statusData.payment.currency,
    paymentStatus: outcome === "paid" ? "paid" : "unpaid",
  };

  const rawPayload = JSON.stringify(payloadObj);
  const sig = signTestWebhookPayload(rawPayload);

  const webhookUrl = new URL("/api/webhooks/stripe", request.nextUrl.origin);
  const webhookRes = await fetch(webhookUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-test-webhook-signature": sig,
    },
    body: rawPayload,
  });

  const result = await webhookRes.json();
  return Response.json({ ok: webhookRes.ok, result });
}
