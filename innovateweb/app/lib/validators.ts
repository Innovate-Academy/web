import { z } from "zod";
import type { CollaboratorRole } from "./domain";

export const AGE_BRACKETS = ["adulto", "14_17", "menor_14"] as const;
export const GUARDIAN_RELATIONS = ["padre", "madre", "tutor"] as const;
export const SUPPORT_CATEGORIES = [
  "duda_curso",
  "pago",
  "reembolso_cancelacion",
  "problema_tecnico",
  "privacidad",
  "reclamacion",
  "otro",
] as const;

export const COLLABORATOR_ROLES: CollaboratorRole[] = [
  "Administrador",
  "Marketing",
  "Profesor",
  "Staff",
  "Gestor",
];

export const enrollmentInputSchema = z
  .object({
    courseSlug: z.string().min(1, "Falta el curso.").max(120),
    cohortId: z.string().min(1, "Falta la cohorte.").max(120),
    studentName: z
      .string()
      .trim()
      .min(2, "Introduce tu nombre y apellidos.")
      .max(120, "Nombre demasiado largo."),
    studentEmail: z
      .string()
      .trim()
      .toLowerCase()
      .email("Introduce un correo electrónico válido.")
      .max(160),
    country: z.string().trim().min(2, "Indica tu país.").max(80),
    locale: z.enum(["es", "ca", "en"]).default("es"),
    priorLevel: z.string().trim().max(80).optional().default(""),
    hasComputerAndInternet: z
      .boolean()
      .refine((v) => v === true, "Debes confirmar que dispones de ordenador y conexión a internet."),
    learningGoal: z.string().trim().max(500).optional().default(""),
    priorKnowledge: z.string().trim().max(500).optional().default(""),
    scheduleAvailability: z.string().trim().max(200).optional().default(""),
    previousProjectUrl: z
      .string()
      .trim()
      .max(300)
      .optional()
      .default("")
      .refine(
        (val) => !val || /^https?:\/\/.+/i.test(val),
        "El enlace al proyecto previo debe empezar por http:// o https://."
      ),
    ageBracket: z.enum(AGE_BRACKETS),
    guardianName: z.string().trim().max(120).optional().default(""),
    guardianEmail: z.string().trim().toLowerCase().max(160).optional().default(""),
    guardianRelation: z.enum(GUARDIAN_RELATIONS).optional(),
    guardianLegalRepDeclared: z.boolean().optional().default(false),
    billingRequested: z.boolean().optional().default(false),
    billingName: z.string().trim().max(160).optional().default(""),
    billingCountry: z.string().trim().max(80).optional().default(""),
    billingAddress: z.string().trim().max(240).optional().default(""),
    billingTaxId: z.string().trim().max(40).optional().default(""),
    acceptTerms: z
      .boolean()
      .refine((v) => v === true, "Debes aceptar las Condiciones de contratación."),
    acceptPrivacy: z
      .boolean()
      .refine((v) => v === true, "Debes leer y aceptar la Política de privacidad."),
    acceptAgeOrGuardian: z
      .boolean()
      .refine((v) => v === true, "Debes confirmar la declaración de mayoría de edad o tutoría."),
    acceptStartConsent: z
      .boolean()
      .refine(
        (v) => v === true,
        "Debes aceptar el inicio del servicio en la fecha de la cohorte y la regla de desistimiento."
      ),
    marketingOptIn: z.boolean().optional().default(false),
    websiteHoneypot: z.string().max(100).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.websiteHoneypot && data.websiteHoneypot.trim().length > 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["websiteHoneypot"],
        message: "Solicitud bloqueada por control antispam.",
      });
    }

    if (data.ageBracket !== "adulto") {
      if (!data.guardianName || data.guardianName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Para menores de 18 años, el nombre del padre, madre o tutor legal es obligatorio.",
        });
      }
      if (!data.guardianEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.guardianEmail)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianEmail"],
          message: "Introduce un correo electrónico válido del padre, madre o tutor legal.",
        });
      }
      if (!data.guardianRelation) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianRelation"],
          message: "Indica la relación (padre, madre o tutor).",
        });
      }
      if (!data.guardianLegalRepDeclared) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianLegalRepDeclared"],
          message: "El representante legal debe declarar su condición.",
        });
      }
    }

    if (data.billingRequested) {
      if (!data.billingName || data.billingName.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingName"],
          message: "Indica el nombre o razón social para la factura.",
        });
      }
      if (!data.billingCountry || data.billingCountry.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingCountry"],
          message: "Indica el país fiscal.",
        });
      }
      if (!data.billingAddress || data.billingAddress.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingAddress"],
          message: "Indica el domicilio fiscal.",
        });
      }
      if (!data.billingTaxId || data.billingTaxId.length < 5) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["billingTaxId"],
          message: "Indica el NIF/NIE/VAT para la factura.",
        });
      }
    }
  });

export type EnrollmentInput = z.infer<typeof enrollmentInputSchema>;

export const waitlistInputSchema = z.object({
  cohortId: z.string().min(1, "Falta la cohorte.").max(120),
  courseId: z.number().int().positive(),
  name: z.string().trim().min(2, "Introduce tu nombre.").max(120),
  email: z.string().trim().toLowerCase().email("Correo no válido.").max(160),
  websiteHoneypot: z.string().max(100).optional().default(""),
});

export const supportInputSchema = z.object({
  name: z.string().trim().min(2, "Introduce tu nombre.").max(120),
  email: z.string().trim().toLowerCase().email("Introduce un correo válido.").max(160),
  category: z.enum(SUPPORT_CATEGORIES),
  message: z
    .string()
    .trim()
    .min(10, "Describe tu consulta con al menos 10 caracteres.")
    .max(3000),
  websiteHoneypot: z.string().max(100).optional().default(""),
});

export const withdrawalInputSchema = z.object({
  reason: z.string().trim().max(500).optional().default(""),
  confirm: z
    .boolean()
    .refine((v) => v === true, "Debes confirmar que deseas desistir del contrato."),
});

export const ROLE_QUESTIONS: Record<
  CollaboratorRole,
  { id: string; label: string; placeholder?: string }[]
> = {
  Profesor: [
    { id: "materia", label: "1. ¿Qué materia o tecnología puedes enseñar?" },
    { id: "nivel", label: "2. ¿Qué nivel puedes impartir?" },
    { id: "experiencia_real", label: "3. Describe tu experiencia real con esa tecnología." },
    { id: "enseniado_antes", label: "4. ¿Has explicado contenidos a otras personas?" },
    { id: "temario", label: "5. ¿Puedes preparar temario, ejercicios y proyecto final?" },
    { id: "explicacion_cero", label: "6. ¿Cómo explicarías un concepto técnico a alguien que empieza desde cero?" },
    { id: "herramientas", label: "7. ¿Qué herramientas utilizas para enseñar?" },
    { id: "disponibilidad_directo", label: "8. ¿Qué disponibilidad tienes para clases en directo?" },
    { id: "google_meet", label: "9. ¿Puedes impartir sesiones por Google Meet?" },
    { id: "ejemplo_material", label: "10. Enlaza un ejemplo de proyecto o material propio." },
    { id: "evaluacion", label: "11. ¿Cómo evaluarías el progreso del alumno?" },
    { id: "alumno_bloqueado", label: "12. ¿Qué harías si un alumno se queda bloqueado?" },
    { id: "menores", label: "13. ¿Has trabajado con menores y cómo garantizas un trato adecuado?" },
  ],
  Marketing: [
    { id: "canales", label: "1. ¿Qué canales sabes gestionar (Instagram, TikTok, YouTube, X u otros)?" },
    { id: "campanas_enlaces", label: "2. Enlaza campañas o perfiles en los que hayas trabajado." },
    { id: "tareas", label: "3. ¿Qué tareas puedes realizar (planificación, copy, diseño, edición, análisis, captación)?" },
    { id: "herramientas", label: "4. ¿Qué herramientas utilizas?" },
    { id: "medicion", label: "5. ¿Cómo medirías el resultado de una campaña?" },
    { id: "adaptacion_mensaje", label: "6. ¿Cómo adaptarías un mensaje a estudiantes interesados en programación?" },
    { id: "acciones_semana", label: "7. ¿Cuántas acciones puedes preparar por semana?" },
    { id: "presupuestos", label: "8. ¿Has trabajado con presupuestos publicitarios (sin datos confidenciales)?" },
    { id: "calendario", label: "9. ¿Cómo organizarías un calendario mensual?" },
    { id: "metricas", label: "10. ¿Qué métricas revisarías y por qué?" },
  ],
  Gestor: [
    { id: "coordinacion", label: "1. ¿Has coordinado grupos, cursos o calendarios?" },
    { id: "alta_alumnos", label: "2. ¿Cómo organizarías el alta de alumnos en una cohorte?" },
    { id: "plazas_espera", label: "3. ¿Cómo controlarías plazas y listas de espera?" },
    { id: "ausencia_profesor", label: "4. ¿Cómo actuarías ante una ausencia del profesor?" },
    { id: "materiales", label: "5. ¿Cómo comprobarías que los materiales están publicados?" },
    { id: "herramientas", label: "6. ¿Qué herramientas de organización conoces?" },
    { id: "incidencias", label: "7. ¿Cómo documentarías incidencias?" },
    { id: "disponibilidad_lectiva", label: "8. ¿Qué disponibilidad tienes durante el periodo lectivo?" },
  ],
  Administrador: [
    { id: "hojas_datos", label: "1. ¿Qué experiencia tienes con hojas de cálculo, formularios y gestión de datos?" },
    { id: "conciliacion_pago", label: "2. ¿Cómo comprobarías que un pago corresponde a una matrícula?" },
    { id: "organizacion", label: "3. ¿Cómo organizarías documentación y registros?" },
    { id: "privacidad_datos", label: "4. ¿Cómo protegerías información privada de alumnos?" },
    { id: "pago_duplicado", label: "5. ¿Qué harías si detectas un pago duplicado?" },
    { id: "tareas_admin", label: "6. ¿Qué tareas administrativas puedes asumir?" },
    { id: "disponibilidad", label: "7. ¿Qué disponibilidad tienes?" },
  ],
  Staff: [
    { id: "atencion_previa", label: "1. ¿Has atendido consultas de usuarios?" },
    { id: "acceso_perdido", label: "2. ¿Cómo responderías a una persona que no encuentra su acceso a Mi Curso o a Meet?" },
    { id: "pago_pendiente", label: "3. ¿Qué harías ante un pago que el alumno afirma haber realizado pero aparece pendiente?" },
    { id: "incidencia_vs_duda", label: "4. ¿Cómo distinguirías una incidencia técnica de una duda académica?" },
    { id: "respuesta_clara", label: "5. ¿Cómo redactas una respuesta clara y respetuosa?" },
    { id: "escalado", label: "6. ¿Cuándo escalarías un caso a Administración o Dirección?" },
  ],
};

export const applicationInputSchema = z.object({
  fullName: z.string().trim().min(2, "Nombre y apellidos obligatorios.").max(120),
  email: z.string().trim().toLowerCase().email("Correo inválido.").max(160),
  country: z.string().trim().min(2, "Indica tu país.").max(80),
  timezone: z.string().trim().min(2, "Indica tu zona horaria.").max(80),
  role: z.enum(["Administrador", "Marketing", "Profesor", "Staff", "Gestor"]),
  weeklyAvailability: z.string().trim().min(1, "Indica tu disponibilidad semanal aproximada.").max(120),
  startDateFrom: z.string().trim().min(4, "Indica desde cuándo podrías empezar.").max(40),
  relatedExperience: z.string().trim().min(10, "Resume tu experiencia relacionada.").max(2000),
  summary: z.string().trim().min(10, "Escribe una breve presentación.").max(2000),
  portfolioUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .default("")
    .refine(
      (v) => !v || /^https?:\/\/.+/i.test(v),
      "El enlace debe empezar por http:// o https://."
    ),
  languages: z.string().trim().min(2, "Indica tus idiomas.").max(200),
  answers: z.record(z.string(), z.string().trim().min(1, "Responde todas las preguntas del puesto.").max(2000)),
  acceptPrivacy: z
    .boolean()
    .refine((v) => v === true, "Debes aceptar el tratamiento de tu candidatura."),
  confirmAccurate: z
    .boolean()
    .refine((v) => v === true, "Debes confirmar que los datos son correctos."),
  marketingOptIn: z.boolean().optional().default(false),
  websiteHoneypot: z.string().max(100).optional().default(""),
});
