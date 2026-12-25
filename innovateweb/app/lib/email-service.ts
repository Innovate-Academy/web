import { Resend } from "resend";
import type { EmailOutboxRecord, EmailTemplateKey } from "./domain";
import { renderEmailTemplate } from "./email-templates";

let resendClient: Resend | null = null;

function getResend(): Resend | null {
  const key = (process.env.RESEND_API_KEY ?? "").trim();
  if (!key || key === "PENDIENTE") return null;
  if (!resendClient) {
    resendClient = new Resend(key);
  }
  return resendClient;
}

export async function deliverEmailNow(
  item: EmailOutboxRecord
): Promise<{
  ok: boolean;
  providerId: string | null;
  error: string | null;
  simulated: boolean;
}> {
  const rendered = renderEmailTemplate(item.template_key, item.payload);
  const resend = getResend();
  const from =
    process.env.EMAIL_FROM ??
    process.env.POSTULACIONES_FROM ??
    "Innovate Academy <no-reply@innovateacademy.site>";

  if (!resend) {
    return {
      ok: true,
      providerId: `sim_${item.id}`,
      error: null,
      simulated: true,
    };
  }

  try {
    const { data, error } = await resend.emails.send({
      from,
      to: item.recipient_email,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
    });

    if (error) {
      return {
        ok: false,
        providerId: null,
        error: error.message ?? "Error del proveedor de correo.",
        simulated: false,
      };
    }

    return {
      ok: true,
      providerId: data?.id ?? null,
      error: null,
      simulated: false,
    };
  } catch (err) {
    return {
      ok: false,
      providerId: null,
      error: err instanceof Error ? err.message : "Fallo al enviar correo.",
      simulated: false,
    };
  }
}

export function buildOutboxDraft(params: {
  uniqueKey: string;
  templateKey: EmailTemplateKey;
  recipientEmail: string;
  payload: Record<string, string>;
}): {
  unique_key: string;
  template_key: EmailTemplateKey;
  recipient_email: string;
  subject: string;
  payload: Record<string, string>;
} {
  const rendered = renderEmailTemplate(params.templateKey, params.payload);
  return {
    unique_key: params.uniqueKey,
    template_key: params.templateKey,
    recipient_email: params.recipientEmail.trim().toLowerCase(),
    subject: rendered.subject,
    payload: params.payload,
  };
}
