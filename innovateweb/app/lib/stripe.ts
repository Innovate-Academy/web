import Stripe from "stripe";

let cachedStripe: Stripe | null = null;

export function isStripeConfigured(): boolean {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  return key.startsWith("sk_test_") || key.startsWith("sk_live_");
}

export function isStripeTestMode(): boolean {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  return !key || key.startsWith("sk_test_");
}

export function getStripeClient(): Stripe | null {
  if (!isStripeConfigured()) return null;
  if (!cachedStripe) {
    cachedStripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  }
  return cachedStripe;
}

export async function createCheckoutSession(params: {
  enrollmentId: string;
  referenceCode: string;
  courseTitle: string;
  cohortName: string;
  amountCents: number;
  currency: string;
  customerEmail: string;
  expiresAtUnix: number;
  appUrl: string;
}): Promise<{
  sessionId: string;
  checkoutUrl: string;
  mode: "stripe" | "simulator";
}> {
  const stripe = getStripeClient();

  if (!stripe) {
    // Modo de prueba local sin clave de Stripe configurada:
    // usa simulador interno que invoca el flujo webhook firmado en entorno de pruebas.
    const sessionId = `cs_test_sim_${params.enrollmentId.replace(/-/g, "")}`;
    const checkoutUrl = `${params.appUrl}/pago/simulador?session_id=${encodeURIComponent(sessionId)}`;
    return { sessionId, checkoutUrl, mode: "simulator" };
  }

  // Stripe exige al menos 30 minutos desde now para expires_at
  const minStripeExpiry = Math.floor(Date.now() / 1000) + 31 * 60;
  const expiresAt = Math.max(params.expiresAtUnix, minStripeExpiry);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: params.customerEmail,
    expires_at: expiresAt,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: params.currency.toLowerCase(),
          unit_amount: params.amountCents,
          product_data: {
            name: params.courseTitle,
            description: `Cohorte: ${params.cohortName} · Ref: ${params.referenceCode}`,
          },
        },
      },
    ],
    metadata: {
      enrollment_id: params.enrollmentId,
      reference_code: params.referenceCode,
    },
    success_url: `${params.appUrl}/pago/resultado?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${params.appUrl}/pago/cancelado?session_id={CHECKOUT_SESSION_ID}`,
  });

  return {
    sessionId: session.id,
    checkoutUrl: session.url ?? `${params.appUrl}/pago/resultado?session_id=${session.id}`,
    mode: "stripe",
  };
}

export async function issueStripeRefund(params: {
  paymentIntentId: string | null;
  amountCents: number;
  reason?: string;
}): Promise<{ refundId: string; status: string }> {
  const stripe = getStripeClient();
  if (!stripe || !params.paymentIntentId || params.paymentIntentId.startsWith("pi_sim_")) {
    return {
      refundId: `re_sim_${Date.now()}`,
      status: "succeeded",
    };
  }

  const refund = await stripe.refunds.create({
    payment_intent: params.paymentIntentId,
    amount: params.amountCents,
    reason: "requested_by_customer",
    metadata: params.reason ? { motivo: params.reason.slice(0, 200) } : undefined,
  });

  return {
    refundId: refund.id,
    status: refund.status ?? "succeeded",
  };
}
