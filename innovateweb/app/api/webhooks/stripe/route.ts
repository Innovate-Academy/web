import { createHmac, timingSafeEqual } from "crypto";
import type Stripe from "stripe";
import { processStripeWebhookEvent } from "@/app/lib/repository";
import { getStripeClient, isStripeTestMode } from "@/app/lib/stripe";

const SIM_SECRET =
  process.env.SESSION_SECRET ??
  "1438e89c17a4a0d5760c0e23651179e06b209a7d4bd37e3f0ae1c46bc75474f2";

export function signTestWebhookPayload(rawBody: string): string {
  return createHmac("sha256", SIM_SECRET).update(rawBody).digest("hex");
}

function verifyTestSignature(rawBody: string, signature: string | null): boolean {
  if (!signature) return false;
  const expected = signTestWebhookPayload(rawBody);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  // Leer el cuerpo sin parsear para verificar la firma criptográfica
  const rawBody = await request.text();
  const stripeSignature = request.headers.get("stripe-signature");
  const testSignature = request.headers.get("x-test-webhook-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  const stripe = getStripeClient();

  if (stripe && webhookSecret) {
    if (!stripeSignature) {
      return Response.json({ error: "Falta firma de Stripe." }, { status: 400 });
    }

    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(rawBody, stripeSignature, webhookSecret);
    } catch {
      return Response.json({ error: "Firma de webhook inválida." }, { status: 400 });
    }

    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded" ||
      event.type === "checkout.session.async_payment_failed" ||
      event.type === "checkout.session.expired"
    ) {
      const session = event.data.object as Stripe.Checkout.Session;
      const result = await processStripeWebhookEvent({
        stripeEventId: event.id,
        eventType: event.type,
        sessionId: session.id,
        paymentIntentId:
          typeof session.payment_intent === "string"
            ? session.payment_intent
            : session.payment_intent?.id ?? null,
        amountTotal: session.amount_total,
        currency: session.currency,
        paymentStatus: session.payment_status,
      });
      return Response.json({ received: true, ...result });
    }

    if (event.type === "charge.refunded") {
      const charge = event.data.object as Stripe.Charge;
      const result = await processStripeWebhookEvent({
        stripeEventId: event.id,
        eventType: event.type,
        paymentIntentId:
          typeof charge.payment_intent === "string"
            ? charge.payment_intent
            : charge.payment_intent?.id ?? null,
        amountRefunded: charge.amount_refunded,
      });
      return Response.json({ received: true, ...result });
    }

    if (event.type === "charge.dispute.created") {
      const dispute = event.data.object as Stripe.Dispute;
      const result = await processStripeWebhookEvent({
        stripeEventId: event.id,
        eventType: event.type,
        paymentIntentId:
          typeof dispute.payment_intent === "string"
            ? dispute.payment_intent
            : dispute.payment_intent?.id ?? null,
      });
      return Response.json({ received: true, ...result });
    }

    return Response.json({ received: true, ignored: true });
  }

  // Modo de prueba local (sin Stripe real configurado): solo acepta firma HMAC interna válida
  if (!isStripeTestMode() || !verifyTestSignature(rawBody, testSignature)) {
    return Response.json(
      { error: "Webhook no configurado o firma inválida." },
      { status: 400 }
    );
  }

  let parsed: {
    id: string;
    type: string;
    sessionId?: string;
    paymentIntentId?: string;
    amountTotal?: number;
    currency?: string;
    paymentStatus?: string;
    amountRefunded?: number;
  };
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Payload inválido." }, { status: 400 });
  }

  const result = await processStripeWebhookEvent({
    stripeEventId: parsed.id,
    eventType: parsed.type,
    sessionId: parsed.sessionId ?? null,
    paymentIntentId: parsed.paymentIntentId ?? null,
    amountTotal: parsed.amountTotal ?? null,
    currency: parsed.currency ?? null,
    paymentStatus: parsed.paymentStatus ?? null,
    amountRefunded: parsed.amountRefunded ?? null,
  });

  return Response.json({ received: true, ...result });
}
