"use client";

import Link from "next/link";
import { useState } from "react";
import {
  FormError,
  FormField,
  LegalCheckbox,
  PriceSummary,
  StatusBadge,
} from "@/app/components/ui";
import {
  canCohortEnroll,
  getCohortFreeSeats,
  type AgeBracket,
  type CohortRecord,
  type CourseRecord,
} from "@/app/lib/domain";
import { enrollmentInputSchema, waitlistInputSchema } from "@/app/lib/validators";

const INPUT_CLASS =
  "w-full rounded-lg border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-foreground outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand/30";

export default function MatriculaClient({
  course,
  cohort,
  user,
}: {
  course: CourseRecord;
  cohort: CohortRecord | null;
  user: { id: string; name: string; email: string } | null;
}) {
  const availability = cohort ? canCohortEnroll(cohort) : { canEnroll: false, reason: "closed" as const };

  // Formulario de lista de espera
  const [waitlistName, setWaitlistName] = useState(user?.name ?? "");
  const [waitlistEmail, setWaitlistEmail] = useState(user?.email ?? "");
  const [waitlistHoneypot, setWaitlistHoneypot] = useState("");
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistDone, setWaitlistDone] = useState(false);
  const [waitlistError, setWaitlistError] = useState<string | null>(null);

  // Formulario de matrícula
  const [studentName, setStudentName] = useState(user?.name ?? "");
  const [studentEmail, setStudentEmail] = useState(user?.email ?? "");
  const [country, setCountry] = useState("España");
  const [locale, setLocale] = useState<"es" | "ca" | "en">("es");
  const [priorLevel, setPriorLevel] = useState("");
  const [hasComputerAndInternet, setHasComputerAndInternet] = useState(false);
  const [learningGoal, setLearningGoal] = useState("");
  const [priorKnowledge, setPriorKnowledge] = useState("");
  const [scheduleAvailability, setScheduleAvailability] = useState("");
  const [previousProjectUrl, setPreviousProjectUrl] = useState("");

  const [ageBracket, setAgeBracket] = useState<AgeBracket>("adulto");
  const [guardianName, setGuardianName] = useState("");
  const [guardianEmail, setGuardianEmail] = useState("");
  const [guardianRelation, setGuardianRelation] = useState<"padre" | "madre" | "tutor">("padre");
  const [guardianLegalRepDeclared, setGuardianLegalRepDeclared] = useState(false);

  const [billingRequested, setBillingRequested] = useState(false);
  const [billingName, setBillingName] = useState("");
  const [billingCountry, setBillingCountry] = useState("España");
  const [billingAddress, setBillingAddress] = useState("");
  const [billingTaxId, setBillingTaxId] = useState("");

  // 5 casillas legales: ninguna premarcada
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [acceptAgeOrGuardian, setAcceptAgeOrGuardian] = useState(false);
  const [acceptStartConsent, setAcceptStartConsent] = useState(false);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [websiteHoneypot, setWebsiteHoneypot] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!cohort || !availability.canEnroll) {
    const title =
      availability.reason === "full"
        ? "Cohorte completa · Lista de espera"
        : availability.reason === "started"
          ? "Cohorte ya iniciada · Avísame de la próxima"
          : "Matrícula temporalmente cerrada · Lista de espera";

    return (
      <main className="mx-auto max-w-2xl px-6 py-14">
        <Link href={`/curso?c=${encodeURIComponent(course.slug)}`} className="text-xs font-semibold text-muted hover:text-foreground">
          ← Volver a la ficha de {course.title}
        </Link>

        <div className="mt-6 rounded-2xl border border-border bg-white p-8">
          <StatusBadge tone="warning">
            {availability.reason === "full" ? "Plazas completas" : "Edición cerrada / iniciada"}
          </StatusBadge>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">{title}</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            {availability.reason === "started"
              ? "Una cohorte iniciada no admite nuevas incorporaciones. Déjanos tu correo para avisarte en cuanto abramos la próxima edición."
              : "No quedan plazas libres en esta cohorte. Puedes apuntarte sin coste ni compromiso; te avisaremos por correo si se libera una plaza o se abre una nueva cohorte."}
          </p>

          {waitlistDone ? (
            <div role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900">
              <p className="font-bold">Solicitud registrada en lista de espera</p>
              <p className="mt-1 text-xs">
                Te hemos enviado un acuse por correo (L-01). No realices ningún pago hasta recibir una comunicación oficial.
              </p>
            </div>
          ) : (
            <form
              className="mt-6 space-y-4"
              onSubmit={async (e) => {
                e.preventDefault();
                if (!cohort) return;
                setWaitlistError(null);
                const parsed = waitlistInputSchema.safeParse({
                  cohortId: cohort.id,
                  courseId: course.id,
                  name: waitlistName,
                  email: waitlistEmail,
                  websiteHoneypot: waitlistHoneypot,
                });
                if (!parsed.success) {
                  setWaitlistError(parsed.error.issues[0]?.message ?? "Revisa tus datos.");
                  return;
                }
                setWaitlistSubmitting(true);
                try {
                  const res = await fetch("/api/waitlist", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(parsed.data),
                  });
                  const data = (await res.json().catch(() => null)) as { error?: string } | null;
                  if (!res.ok) throw new Error(data?.error ?? "No se pudo registrar.");
                  setWaitlistDone(true);
                } catch (err) {
                  setWaitlistError(err instanceof Error ? err.message : "Error inesperado.");
                } finally {
                  setWaitlistSubmitting(false);
                }
              }}
            >
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
                value={waitlistHoneypot}
                onChange={(e) => setWaitlistHoneypot(e.target.value)}
              />
              <FormField id="waitlist-name" label="Nombre y apellidos" required>
                <input
                  id="waitlist-name"
                  type="text"
                  required
                  value={waitlistName}
                  onChange={(e) => setWaitlistName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>
              <FormField id="waitlist-email" label="Correo electrónico" required>
                <input
                  id="waitlist-email"
                  type="email"
                  required
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>
              <FormError message={waitlistError} />
              <button
                type="submit"
                disabled={waitlistSubmitting || !cohort}
                className="w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-50"
              >
                {waitlistSubmitting
                  ? "Registrando..."
                  : availability.reason === "started"
                    ? "Avísame de la próxima"
                    : "Apuntarme a la lista de espera"}
              </button>
            </form>
          )}
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="mx-auto max-w-xl px-6 py-16 text-center">
        <div className="rounded-2xl border border-border bg-white p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Matrícula · {course.title}
          </p>
          <h1 className="mt-4 text-2xl font-bold tracking-tight">
            Inicia sesión para matricularte
          </h1>
          <p className="mt-3 text-sm text-muted">
            Necesitamos vincular la matrícula a tu cuenta de la web para que puedas acceder a Mi Curso, al calendario, a las clases en directo y al botón de desistimiento.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(`/matricula/${course.slug}?cohort=${cohort.id}`)}`}
            className="mt-6 inline-block w-full rounded-lg bg-brand py-3 text-sm font-semibold text-white hover:bg-brand-hover"
          >
            Iniciar sesión con tu cuenta web
          </Link>
        </div>
      </main>
    );
  }

  const freeSeats = getCohortFreeSeats(cohort);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || !cohort) return;
    setSubmitError(null);
    setFieldErrors({});

    const payload = {
      courseSlug: course.slug,
      cohortId: cohort.id,
      studentName,
      studentEmail,
      country,
      locale,
      priorLevel,
      hasComputerAndInternet,
      learningGoal,
      priorKnowledge,
      scheduleAvailability,
      previousProjectUrl,
      ageBracket,
      guardianName,
      guardianEmail,
      guardianRelation: ageBracket === "adulto" ? undefined : guardianRelation,
      guardianLegalRepDeclared,
      billingRequested,
      billingName,
      billingCountry,
      billingAddress,
      billingTaxId,
      acceptTerms,
      acceptPrivacy,
      acceptAgeOrGuardian,
      acceptStartConsent,
      marketingOptIn,
      websiteHoneypot,
    };

    const parsed = enrollmentInputSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setSubmitError(parsed.error.issues[0]?.message ?? "Revisa los campos marcados.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/enrollments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const data = (await res.json().catch(() => null)) as {
        error?: string;
        checkoutUrl?: string;
      } | null;

      if (!res.ok || !data?.checkoutUrl) {
        throw new Error(
          data?.error ?? "No se pudo iniciar la sesión de pago. Inténtalo de nuevo."
        );
      }

      window.location.href = data.checkoutUrl;
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Error al procesar la matrícula.");
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <Link
        href={`/curso?c=${encodeURIComponent(course.slug)}`}
        className="text-xs font-semibold text-muted hover:text-foreground"
      >
        ← Volver a la ficha de {course.title}
      </Link>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand">
            Matrícula y pago directo
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">
            Matriculación en {course.title}
          </h1>
          <p className="mt-1 text-sm text-muted">
            Cohorte {cohort.internal_name} · {freeSeats} {freeSeats === 1 ? "plaza libre" : "plazas libres"}
          </p>
        </div>
        <StatusBadge tone="success">Reserva temporal de 30 min al confirmar</StatusBadge>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-8 lg:grid-cols-[1.45fr_0.9fr]"
      >
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="hidden"
          value={websiteHoneypot}
          onChange={(e) => setWebsiteHoneypot(e.target.value)}
        />

        <div className="space-y-8">
          <section className="rounded-xl border border-border bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">1. Datos del alumno</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="studentName" label="Nombre y apellidos" required error={fieldErrors.studentName}>
                <input
                  id="studentName"
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>

              <FormField
                id="studentEmail"
                label="Correo electrónico para recibos y avisos"
                required
                error={fieldErrors.studentEmail}
              >
                <input
                  id="studentEmail"
                  type="email"
                  required
                  value={studentEmail}
                  onChange={(e) => setStudentEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>

              <FormField id="country" label="País de residencia" required error={fieldErrors.country}>
                <input
                  id="country"
                  type="text"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className={INPUT_CLASS}
                />
              </FormField>

              <FormField id="locale" label="Idioma preferido" required>
                <select
                  id="locale"
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as "es" | "ca" | "en")}
                  className={INPUT_CLASS}
                >
                  <option value="es">Español</option>
                </select>
              </FormField>
            </div>

            <div className="rounded-lg border border-border bg-background/70 p-4 text-xs">
              <p className="font-semibold text-foreground">Curso y cohorte seleccionados (no editables)</p>
              <p className="mt-1 text-muted">
                {course.title} · {cohort.internal_name} · {cohort.schedule_text} ({cohort.timezone})
              </p>
            </div>

            <FormField id="priorLevel" label="Nivel previo (opcional)">
              <input
                id="priorLevel"
                type="text"
                placeholder="Ej. Ninguno, básico, intermedio"
                value={priorLevel}
                onChange={(e) => setPriorLevel(e.target.value)}
                className={INPUT_CLASS}
              />
            </FormField>

            <LegalCheckbox
              id="hasComputer"
              checked={hasComputerAndInternet}
              onChange={setHasComputerAndInternet}
              required
              error={fieldErrors.hasComputerAndInternet}
            >
              Confirmo que el alumno dispone de ordenador y conexión a internet adecuados para seguir las clases por Google Meet.
            </LegalCheckbox>

            <details className="rounded-lg border border-border p-4 text-xs">
              <summary className="cursor-pointer font-semibold text-foreground">
                Información adicional para el profesor (opcional)
              </summary>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <FormField id="learningGoal" label="Objetivo de aprendizaje">
                  <input
                    id="learningGoal"
                    type="text"
                    value={learningGoal}
                    onChange={(e) => setLearningGoal(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="priorKnowledge" label="Conocimientos previos">
                  <input
                    id="priorKnowledge"
                    type="text"
                    value={priorKnowledge}
                    onChange={(e) => setPriorKnowledge(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="scheduleAvailability" label="Disponibilidad horaria">
                  <input
                    id="scheduleAvailability"
                    type="text"
                    value={scheduleAvailability}
                    onChange={(e) => setScheduleAvailability(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="previousProjectUrl" label="Enlace a algún proyecto previo" error={fieldErrors.previousProjectUrl}>
                  <input
                    id="previousProjectUrl"
                    type="url"
                    placeholder="https://..."
                    value={previousProjectUrl}
                    onChange={(e) => setPreviousProjectUrl(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
              </div>
            </details>
          </section>

          <section className="rounded-xl border border-border bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">2. Tramo de edad y representante legal</h2>
            <p className="text-xs text-muted">
              No solicitamos la fecha de nacimiento completa para minimizar datos personales.
            </p>

            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                { value: "adulto", label: "Tengo 18 años o más" },
                { value: "14_17", label: "Tengo entre 14 y 17 años" },
                { value: "menor_14", label: "Tengo menos de 14 años" },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-xs font-medium transition-colors ${
                    ageBracket === opt.value
                      ? "border-brand bg-brand/5 text-foreground"
                      : "border-border bg-white text-muted hover:border-brand/40"
                  }`}
                >
                  <input
                    type="radio"
                    name="ageBracket"
                    value={opt.value}
                    checked={ageBracket === opt.value}
                    onChange={() => setAgeBracket(opt.value as AgeBracket)}
                    className="accent-brand"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            {ageBracket !== "adulto" && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/50 p-5 space-y-4">
                <p className="text-xs leading-relaxed text-amber-900">
                  <strong>Matrícula de menor de 18 años:</strong>{" "}
                  {ageBracket === "menor_14"
                    ? "Para menores de 14 años es obligatorio que el padre, madre o tutor legal contrate, pague, consienta el tratamiento de datos y actúe en nombre del menor."
                    : "Para alumnos de 14 a 17 años, el representante legal contrata y realiza el pago, y se le informará de todas las comunicaciones del curso."}{" "}
                  <Link href="/familias" target="_blank" className="font-semibold text-brand underline">
                    Ver normas para familias
                  </Link>
                  .
                </p>

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField id="guardianName" label="Nombre y apellidos del representante legal" required error={fieldErrors.guardianName}>
                    <input
                      id="guardianName"
                      type="text"
                      required
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </FormField>

                  <FormField id="guardianEmail" label="Correo del representante legal" required error={fieldErrors.guardianEmail}>
                    <input
                      id="guardianEmail"
                      type="email"
                      required
                      value={guardianEmail}
                      onChange={(e) => setGuardianEmail(e.target.value)}
                      className={INPUT_CLASS}
                    />
                  </FormField>

                  <FormField id="guardianRelation" label="Relación con el menor" required error={fieldErrors.guardianRelation}>
                    <select
                      id="guardianRelation"
                      value={guardianRelation}
                      onChange={(e) => setGuardianRelation(e.target.value as "padre" | "madre" | "tutor")}
                      className={INPUT_CLASS}
                    >
                      <option value="padre">Padre</option>
                      <option value="madre">Madre</option>
                      <option value="tutor">Tutor legal</option>
                    </select>
                  </FormField>
                </div>

                <LegalCheckbox
                  id="guardianLegalRep"
                  checked={guardianLegalRepDeclared}
                  onChange={setGuardianLegalRepDeclared}
                  required
                  error={fieldErrors.guardianLegalRepDeclared}
                >
                  Declaro bajo mi responsabilidad ser padre, madre o tutor legal del alumno menor y autorizo su matrícula y comunicación en canal web moderado.
                </LegalCheckbox>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-white p-6 space-y-4">
            <h2 className="text-base font-bold text-foreground">3. Facturación (opcional)</h2>
            <LegalCheckbox
              id="billingRequested"
              checked={billingRequested}
              onChange={setBillingRequested}
            >
              Necesito factura con datos fiscales (no es necesario aportar DNI ni datos bancarios si no requieres factura fiscal).
            </LegalCheckbox>

            {billingRequested && (
              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <FormField id="billingName" label="Nombre o razón social" required error={fieldErrors.billingName}>
                  <input
                    id="billingName"
                    type="text"
                    value={billingName}
                    onChange={(e) => setBillingName(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="billingTaxId" label="NIF / NIE / VAT" required error={fieldErrors.billingTaxId}>
                  <input
                    id="billingTaxId"
                    type="text"
                    value={billingTaxId}
                    onChange={(e) => setBillingTaxId(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="billingCountry" label="País fiscal" required error={fieldErrors.billingCountry}>
                  <input
                    id="billingCountry"
                    type="text"
                    value={billingCountry}
                    onChange={(e) => setBillingCountry(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
                <FormField id="billingAddress" label="Domicilio fiscal" required error={fieldErrors.billingAddress}>
                  <input
                    id="billingAddress"
                    type="text"
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </FormField>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-border bg-white p-6 space-y-3">
            <h2 className="text-base font-bold text-foreground">4. Aceptaciones legales</h2>
            <p className="text-xs text-muted">
              Cada aceptación guarda el documento, su versión vigente, la fecha/hora y quién la aceptó.
            </p>

            <LegalCheckbox
              id="acceptTerms"
              checked={acceptTerms}
              onChange={setAcceptTerms}
              required
              error={fieldErrors.acceptTerms}
            >
              He leído y acepto las{" "}
              <Link href="/terminos-servicios" target="_blank" className="font-semibold text-brand underline">
                Condiciones de contratación
              </Link>
              .
            </LegalCheckbox>

            <LegalCheckbox
              id="acceptPrivacy"
              checked={acceptPrivacy}
              onChange={setAcceptPrivacy}
              required
              error={fieldErrors.acceptPrivacy}
            >
              He leído la{" "}
              <Link href="/privacidad" target="_blank" className="font-semibold text-brand underline">
                Política de privacidad
              </Link>
              .
            </LegalCheckbox>

            <LegalCheckbox
              id="acceptAgeOrGuardian"
              checked={acceptAgeOrGuardian}
              onChange={setAcceptAgeOrGuardian}
              required
              error={fieldErrors.acceptAgeOrGuardian}
            >
              {ageBracket === "adulto"
                ? "Tengo 18 años o más."
                : "Soy el padre, madre o tutor legal del alumno menor y actúo en su nombre."}
            </LegalCheckbox>

            <LegalCheckbox
              id="acceptStartConsent"
              checked={acceptStartConsent}
              onChange={setAcceptStartConsent}
              required
              error={fieldErrors.acceptStartConsent}
            >
              Solicito que el servicio comience en la fecha de inicio de la cohorte y entiendo que, si desisto una vez iniciado, deberé abonar la parte proporcional ya prestada (
              <Link href="/desistimiento" target="_blank" className="font-semibold text-brand underline">
                ver cálculo y derecho de desistimiento
              </Link>
              ).
            </LegalCheckbox>

            <LegalCheckbox
              id="marketingOptIn"
              checked={marketingOptIn}
              onChange={setMarketingOptIn}
            >
              (Opcional) Quiero recibir novedades de Innovate Academy por correo.
            </LegalCheckbox>
          </section>
        </div>

        <aside className="lg:sticky lg:top-8 lg:self-start space-y-4">
          <PriceSummary
            courseTitle={course.title}
            cohortName={cohort.internal_name}
            startDate={cohort.start_date}
            timezone={cohort.timezone}
            scheduleText={cohort.schedule_text}
            amountCents={cohort.final_price_cents || course.price_cents}
            currency={course.currency}
            taxRateBps={course.tax_rate_bps}
          />

          {submitError && (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-800">
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-brand px-5 py-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting ? "Reservando plaza y redirigiendo..." : "Pedido con obligación de pago"}
          </button>

          <p className="text-[11px] leading-relaxed text-muted text-center">
            Al pulsar «Pedido con obligación de pago» reservamos tu plaza durante 30 minutos y te redirigimos a Stripe Checkout. La web nunca almacena datos de tarjeta.
          </p>
        </aside>
      </form>
    </main>
  );
}
