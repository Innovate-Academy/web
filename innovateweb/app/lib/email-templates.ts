import type { EmailTemplateKey } from "./domain";
import { LEGAL_INFO, titularLegal } from "./legal";

export function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? "");
}

function wrapHtml(subject: string, bodyText: string): string {
  const paragraphs = bodyText
    .trim()
    .split(/\n\n+/)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;line-height:1.6;color:#1f2937;font-size:14px">${escapeHtml(block).replace(/\n/g, "<br/>")}</p>`
    )
    .join("");

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px;background:#fbfbf8;font-family:Inter,Arial,Helvetica,sans-serif;color:#171717">
  <div style="max-width:580px;margin:0 auto;background:#ffffff;border:1px solid #ecece6;border-radius:12px;padding:28px">
    <p style="margin:0 0 18px;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#3b82f6">Innovate Academy</p>
    ${paragraphs}
    <hr style="border:none;border-top:1px solid #ecece6;margin:24px 0 16px" />
    <p style="margin:0;font-size:11px;line-height:1.5;color:#6b7280">
      Responsable: ${escapeHtml(titularLegal)} · Soporte: <a href="${escapeHtml(LEGAL_INFO.web)}/soporte" style="color:#3b82f6">${escapeHtml(LEGAL_INFO.web)}/soporte</a> · Privacidad: <a href="${escapeHtml(LEGAL_INFO.web)}/privacidad" style="color:#3b82f6">${escapeHtml(LEGAL_INFO.web)}/privacidad</a>
    </p>
  </div>
</body>
</html>`;
}

interface RawTemplate {
  subject: string;
  body: string;
}

const TEMPLATES: Record<EmailTemplateKey, RawTemplate> = {
  "M-01": {
    subject: "Pago confirmado: tu plaza en {{curso}} está reservada",
    body: `Hola {{nombre}},

Hemos confirmado tu pago de {{importe}} {{moneda}} (referencia {{referencia}}). Tu matrícula en {{curso}} ({{cohorte}}) está activa y las clases empiezan el {{fecha_inicio}}.

Horario: {{horario}} · Zona horaria: {{zona_horaria}}.

Entra en Mi Curso con tu cuenta de la web para ver el calendario y el enlace a las clases. Las clases se realizan por Google Meet; no compartas públicamente los enlaces privados.

Tienes derecho a desistir del contrato durante 14 días naturales desde hoy: puedes hacerlo desde Mi Curso (botón «Desistir del contrato») o desde {{url_desistimiento}}.

Responsable del tratamiento: {{titular}}. Más información en {{url_privacidad}}. Si necesitas ayuda, escríbenos desde {{url_ayuda}}.

Un saludo,
Administración de Innovate Academy`,
  },
  "M-02": {
    subject: "Estamos verificando tu pago de {{curso}}",
    body: `Hola {{nombre}},

Hemos recibido el retorno de tu proceso de pago para {{curso}}, pero todavía no podemos confirmar la operación.

No realices un segundo pago por ahora. Nuestro sistema está verificando el estado con el proveedor de pagos y te enviaremos otra notificación cuando exista una confirmación.

Si el estado no cambia o necesitas ayuda, responde a este correo e indica la referencia {{referencia_solicitud}}.

Un saludo,
Administración de Innovate Academy`,
  },
  "M-03": {
    subject: "No se ha completado el pago de {{curso}}",
    body: `Hola {{nombre}},

El proveedor de pagos nos ha indicado que el proceso para {{curso}} no se ha completado. No se ha confirmado tu matrícula.

Si todavía deseas continuar y hay plaza, puedes volver a iniciar el pago aquí: {{enlace_reintento}}

Antes de intentarlo de nuevo, comprueba el estado de tu banco o método de pago para evitar duplicidades. Si ves un cargo pero la web indica que el pago ha fallado, no repitas la operación y contacta con soporte.

Un saludo,
Administración de Innovate Academy`,
  },
  "M-04": {
    subject: "Hemos recibido tu desistimiento",
    body: `Hola {{nombre}},

El {{fecha_hora}} hemos recibido tu solicitud de desistimiento del contrato de {{curso}}.

Calcularemos el importe a devolver y te lo abonaremos por el mismo medio de pago, sin demora indebida y como máximo en 14 días naturales desde hoy. Te avisaremos cuando el reembolso esté emitido.

Un saludo,
Administración de Innovate Academy`,
  },
  "M-05": {
    subject: "Reembolso emitido: {{curso}}",
    body: `Hola {{nombre}},

Hemos emitido el reembolso de {{importe_reembolso}} {{moneda}} correspondiente a {{curso}}, por el mismo medio de pago que utilizaste.

{{detalle_calculo}}

El abono puede tardar unos días en reflejarse según tu banco. Tu matrícula ha quedado en baja y el acceso al curso se ha desactivado.

Un saludo,
Administración de Innovate Academy`,
  },
  "M-06": {
    subject: "Actualización importante sobre {{curso}}",
    body: `Hola {{nombre}},

Te informamos de un cambio en {{curso}} ({{cohorte}}): {{descripcion_cambio}}.

Horario anterior: {{horario_anterior}} · Nuevo horario: {{horario_nuevo}} · Fecha afectada: {{fecha_sesion}}.

Si el cambio no te encaja o la cohorte se cancela, puedes elegir entre cambiar de grupo o solicitar el reembolso íntegro respondiendo a este correo. Lamentamos las molestias.

Un saludo,
Administración de Innovate Academy`,
  },
  "L-01": {
    subject: "Tu solicitud para {{curso}} está en lista de espera",
    body: `Hola {{nombre}},

Gracias por tu interés en {{curso}}. En este momento no podemos ofrecerte una plaza confirmada y has quedado en lista de espera. Si se libera una plaza o se abre una nueva cohorte, nos pondremos en contacto contigo.

No realices ningún pago mientras no recibas una comunicación oficial de Innovate Academy.

Un saludo,
Administración de Innovate Academy`,
  },
  "L-02": {
    subject: "Hay una plaza disponible en {{curso}}",
    body: `Hola {{nombre}},

Se ha liberado una plaza en {{curso}} ({{cohorte}}, inicio {{fecha_inicio}}). Puedes matricularte desde {{enlace_matricula}}. La plaza no se reserva hasta que inicies el pago y se confirma solo al verificarse el cobro.

Un saludo,
Administración de Innovate Academy`,
  },
  "P-01": {
    subject: "Hemos recibido tu candidatura en Innovate Academy",
    body: `Hola {{nombre}},

Hemos recibido correctamente tu candidatura para el área de {{area}} en Innovate Academy. Nuestro equipo revisará la información y, si necesitamos ampliar algún dato o queremos avanzar, nos pondremos en contacto contigo mediante este correo.

El envío de la candidatura no implica una aceptación automática ni garantiza una incorporación al equipo.
Gracias por tu interés en formar parte de Innovate Academy.

Equipo de Innovate Academy · {{email_oficial}}`,
  },
  "P-02": {
    subject: "Información adicional sobre tu candidatura",
    body: `Hola {{nombre}},

Estamos revisando tu candidatura para el área de {{area}} y necesitamos información adicional. Puedes completarla desde este enlace seguro: {{enlace_seguro}}

El enlace estará disponible hasta {{fecha_caducidad}}. Si tienes algún problema para acceder, responde a este correo.

Equipo de selección de Innovate Academy`,
  },
  "P-03": {
    subject: "Siguiente paso en tu candidatura a Innovate Academy",
    body: `Hola {{nombre}},

Nos gustaría avanzar con tu candidatura para el área de {{area}} y proponerte una conversación para conocer mejor tu experiencia y disponibilidad.

Fecha: {{fecha}} · Hora: {{hora}} ({{zona_horaria}}) · Formato: Google Meet · Enlace: {{enlace_meet}}

Si no puedes asistir, responde a este correo para valorar otra fecha.

Equipo de Innovate Academy`,
  },
  "P-04": {
    subject: "Actualización de tu candidatura en Innovate Academy",
    body: `Hola {{nombre}},

Nos alegra comunicarte que tu candidatura para el área de {{area}} ha sido aceptada.

Antes de habilitar accesos y asignar tareas recibirás la información sobre funciones, persona responsable, herramientas, permisos y condiciones de colaboración. No compartas contraseñas ni utilices cuentas personales para gestionar información de alumnos.

Por favor, responde a este correo para confirmar que has recibido la comunicación. Bienvenido/a a Innovate Academy.

Dirección de Innovate Academy`,
  },
  "P-05": {
    subject: "Actualización de tu candidatura en Innovate Academy",
    body: `Hola {{nombre}},

Gracias por tu interés y por el tiempo dedicado a presentar tu candidatura para el área de {{area}}. En esta ocasión hemos decidido continuar el proceso con otros perfiles que se ajustan mejor a las necesidades actuales de la academia.

Agradecemos tu interés en Innovate Academy y te deseamos lo mejor en tus próximos proyectos.

Equipo de selección de Innovate Academy`,
  },
  "R-01": {
    subject: "Recordatorio: {{curso}} comienza el {{fecha_inicio}}",
    body: `Hola {{nombre}},

Te recordamos que {{curso}} comienza el {{fecha_inicio}}. Horario: {{horario}} ({{zona_horaria}}).
Calendario: {{enlace_calendario}}.

Te recomendamos comprobar con antelación el acceso a Mi Curso y disponer de conexión a Internet y equipo preparado para seguir la sesión. Si tienes algún problema de acceso, contacta con soporte antes del inicio.

Equipo de Innovate Academy`,
  },
  "D-01": {
    subject: "Documento de pago disponible para {{curso}}",
    body: `Hola {{nombre}},

El documento asociado a tu pago de {{curso}} está disponible. Tipo: {{tipo_documento}} · Referencia: {{numero_documento}} · Fecha: {{fecha_documento}} · Importe: {{importe}} {{moneda}}.

Puedes consultarlo desde este enlace privado: {{enlace_documento}}. Si detectas algún dato incorrecto, contacta con administración desde {{url_ayuda}}.

Administración de Innovate Academy`,
  },
  "T-01": {
    subject: "Hemos recibido tu consulta ({{ticket_id}})",
    body: `Hola {{nombre}},

Hemos recibido tu mensaje y se ha creado la consulta {{ticket_id}} (categoría {{categoria}}). El equipo de soporte responderá a esta dirección; si necesitas añadir información, responde a este mensaje manteniendo el asunto.

Por seguridad, no envíes contraseñas, códigos de verificación ni datos completos de tarjetas.

Soporte de Innovate Academy`,
  },
};

export function renderEmailTemplate(
  templateKey: EmailTemplateKey,
  variables: Record<string, string>
): { subject: string; text: string; html: string } {
  const tpl = TEMPLATES[templateKey];
  const mergedVars: Record<string, string> = {
    titular: titularLegal,
    url_privacidad: `${LEGAL_INFO.web}/privacidad`,
    url_ayuda: `${LEGAL_INFO.web}/soporte`,
    url_desistimiento: `${LEGAL_INFO.web}/desistimiento`,
    email_oficial: LEGAL_INFO.email,
    ...variables,
  };
  const subject = interpolate(tpl.subject, mergedVars);
  const text = interpolate(tpl.body, mergedVars);
  const html = wrapHtml(subject, text);
  return { subject, text, html };
}
