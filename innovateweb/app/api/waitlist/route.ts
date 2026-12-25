import { checkRateLimit, getClientIp } from "@/app/lib/rate-limit";
import { addWaitlistEntry } from "@/app/lib/repository";
import { waitlistInputSchema } from "@/app/lib/validators";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const ipLimit = checkRateLimit(`waitlist:${ip}`, 10, 60_000);
  if (!ipLimit.allowed) {
    return Response.json(
      { error: "Demasiados intentos. Espera un momento e inténtalo de nuevo." },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = waitlistInputSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: parsed.error.issues[0]?.message ?? "Datos inválidos.",
        issues: parsed.error.issues,
      },
      { status: 400 }
    );
  }

  if (parsed.data.websiteHoneypot.trim().length > 0) {
    return Response.json({ error: "Solicitud rechazada." }, { status: 400 });
  }

  const result = await addWaitlistEntry({
    cohortId: parsed.data.cohortId,
    courseId: parsed.data.courseId,
    name: parsed.data.name,
    email: parsed.data.email,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 422 });
  }

  return Response.json({ ok: true, entry: result.entry }, { status: 201 });
}
