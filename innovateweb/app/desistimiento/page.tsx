import type { Metadata } from "next";
import Link from "next/link";
import {
  LegalLayout,
  LegalList,
  LegalNote,
  LegalSection,
} from "../components/LegalLayout";
import { LEGAL_INFO, titularLegal } from "../lib/legal";
import { getStudentEnrollments } from "../lib/repository";
import { getSession } from "../lib/session";
import DesistimientoClient, { type WithdrawableEnrollment } from "./DesistimientoClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Desistimiento y reembolsos",
  description:
    "Derecho de desistimiento de 14 días, función online de desistimiento y cálculo de reembolso en Innovate Academy.",
};

const ASUNTO = "Desistimiento de contrato - Innovate Academy";
const CUERPO = `A la atención de ${titularLegal}${
  LEGAL_INFO.domicilio ? `, ${LEGAL_INFO.domicilio}` : ""
}, ${LEGAL_INFO.email}:

Por la presente le comunico que desisto de mi contrato de prestación del siguiente servicio:

Curso y cohorte:
Contratado el (fecha):
Nombre del consumidor:
Domicilio del consumidor:
Correo electrónico:
Fecha:`;

const MAILTO = `mailto:${LEGAL_INFO.email}?subject=${encodeURIComponent(
  ASUNTO
)}&body=${encodeURIComponent(CUERPO)}`;

export default async function Desistimiento({
  searchParams,
}: {
  searchParams: Promise<{ matricula?: string }>;
}) {
  const { matricula } = await searchParams;
  const user = await getSession();
  const rows = user ? await getStudentEnrollments(user.email) : [];
  const withdrawable: WithdrawableEnrollment[] = rows
    .filter((r) => Boolean(r.payment))
    .map((r) => ({
      enrollment: r.enrollment,
      course: r.course,
      cohort: r.cohort,
      payment: r.payment!,
      withdrawal: r.withdrawal,
    }));

  return (
    <LegalLayout
      title="Política de desistimiento y reembolso"
      current="/desistimiento"
      intro="Tienes derecho a desistir del contrato en un plazo de 14 días naturales sin indicar el motivo. Puedes ejercerlo directamente desde aquí con un clic o mediante correo electrónico."
    >
      <DesistimientoClient
        items={withdrawable}
        preselectedId={matricula ?? null}
        isLoggedIn={Boolean(user)}
      />

      <LegalSection title="1. Derecho de desistimiento">
        <p>
          Tienes derecho a desistir de este contrato en un plazo de 14 días naturales sin indicar el motivo. El plazo empieza el día en que se celebra el contrato, es decir, cuando completas el pago y confirmamos tu matrícula.
        </p>
      </LegalSection>

      <LegalSection title="2. Cómo ejercerlo">
        <p>
          Puedes pulsar el botón «Desistir del contrato» en{" "}
          <Link href="/mi-curso" className="font-semibold text-brand hover:text-brand-hover">
            Mi Curso
          </Link>{" "}
          o usar el panel superior en esta misma página. También puedes escribir a{" "}
          <a href={`mailto:${LEGAL_INFO.email}`} className="font-semibold text-brand hover:text-brand-hover">
            {LEGAL_INFO.email}
          </a>{" "}
          o usar el{" "}
          <Link href="/soporte" className="font-semibold text-brand hover:text-brand-hover">
            formulario de soporte
          </Link>
          . Te enviaremos un acuse de recibo inmediato en soporte duradero.
        </p>
        <a
          href={MAILTO}
          className="inline-flex rounded-lg border border-border bg-white px-4 py-2.5 text-xs font-semibold text-foreground transition-colors hover:bg-gray-50"
        >
          Desistir también por correo electrónico
        </a>
      </LegalSection>

      <LegalSection title="3. Efectos">
        <p>
          Te devolveremos los pagos recibidos correspondientes, sin demora indebida y como máximo en 14 días naturales desde que nos comuniques tu decisión, por el mismo medio de pago que usaste. No se te cobrará ninguna penalización.
        </p>
      </LegalSection>

      <LegalSection title="4. Si el curso ya ha empezado">
        <p>
          Al matricularte solicitas expresamente que el curso comience en la fecha de inicio de la cohorte. Si desistes cuando ya ha empezado, deberás abonar la parte proporcional al servicio ya prestado hasta que comunicas el desistimiento.
        </p>
        <LegalNote>
          <strong className="text-foreground">Cálculo:</strong> importe pagado × sesiones restantes ÷ sesiones totales. Ejemplo ilustrativo: curso de 90,00 € con 16 sesiones y 4 ya impartidas → devolución de 67,50 €. Si desistes antes del inicio, se devuelve el 100 %.
        </LegalNote>
      </LegalSection>

      <LegalSection title="5. Servicio completamente ejecutado">
        <p>
          Perderías el derecho de desistimiento solo si el servicio se ha ejecutado por completo con tu consentimiento previo y expreso. Como los cursos duran varios meses, esto solo ocurriría al terminar el curso.
        </p>
      </LegalSection>

      <LegalSection title="6. Reembolsos fuera del plazo de 14 días">
        <p>
          Fuera del plazo legal de desistimiento no procede reembolso salvo cancelación por parte de la academia o causa de fuerza mayor. Podemos valorar, caso por caso, un cambio a otra cohorte cuando la plaza lo permita.
        </p>
      </LegalSection>

      <LegalSection title="7. Cancelación por la academia">
        <p>
          Si una cohorte no alcanza el mínimo de alumnos o se cancela, devolvemos el importe íntegro o puedes pasar a otra cohorte, a tu elección.
        </p>
      </LegalSection>

      <LegalSection title="8. Modelo de formulario de desistimiento">
        <p>
          Cumplimenta y envía este formulario únicamente si deseas desistir del contrato por correo.
        </p>
        <div className="rounded-lg border border-border bg-panel p-5 text-xs leading-relaxed">
          <p>
            A la atención de {titularLegal}
            {LEGAL_INFO.domicilio ? `, ${LEGAL_INFO.domicilio}` : ""}, {LEGAL_INFO.email}:
          </p>
          <p className="mt-3">
            Por la presente le comunico que desisto de mi contrato de prestación del siguiente servicio:
          </p>
          <LegalList
            items={[
              "Curso y cohorte: ______________________________________",
              "Contratado el: ____ / ____ / ________",
              "Nombre del consumidor: ______________________________",
              "Domicilio del consumidor: ____________________________",
              "Correo electrónico: __________________________________",
              "Fecha: ____ / ____ / ________",
            ]}
          />
        </div>
      </LegalSection>
    </LegalLayout>
  );
}
