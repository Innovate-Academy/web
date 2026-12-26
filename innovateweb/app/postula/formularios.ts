export type CampoFormulario = {
  id: string;
  label: string;
  tipo:
    | "text"
    | "email"
    | "number"
    | "textarea"
    | "radio"
    | "url"
    | "archivos";
  requerido?: boolean;
  placeholder?: string;
  ayuda?: string;
  opciones?: string[];
  min?: number;
  max?: number;
  maxLength?: number;
  autoComplete?: string;
};

export type SeccionFormulario = {
  titulo: string;
  campos: CampoFormulario[];
};

export type ArchivosFormulario = {
  maxArchivos: number;
  maxTamanoMb: number;
  ayuda?: string;
};

export type FormularioPostulacion = {
  secciones: SeccionFormulario[];
  archivos?: ArchivosFormulario;
};

const HORAS_SEMANALES = [
  "1-2 horas",
  "2-4 horas",
  "4-8 horas",
  "+10 horas",
];

export const FORMULARIOS: Record<string, FormularioPostulacion> = {
  Marketing: {
    archivos: {
      maxArchivos: 5,
      maxTamanoMb: 10,
    },
    secciones: [
      {
        titulo: "1. Información personal",
        campos: [
          {
            id: "nombre",
            label: "Nombre completo",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            autoComplete: "name",
            placeholder: "Tu nombre completo",
          },
          {
            id: "edad",
            label: "Edad",
            tipo: "number",
            requerido: true,
            min: 1,
            max: 120,
            placeholder: "Ej: 20",
          },
          {
            id: "pais_zona",
            label: "País / Zona horaria",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            placeholder: "Ej: México (GMT-6)",
          },
          {
            id: "discord",
            label: "Usuario de Discord",
            tipo: "text",
            requerido: true,
            maxLength: 100,
            placeholder: "usuario#0000 o @usuario",
          },
          {
            id: "email",
            label: "Correo electrónico",
            tipo: "email",
            requerido: true,
            maxLength: 160,
            autoComplete: "email",
            placeholder: "tu@ejemplo.com",
          },
        ],
      },
      {
        titulo: "2. Experiencia",
        campos: [
          {
            id: "experiencia_marketing",
            label:
              "¿Tienes experiencia en marketing? Descríbela brevemente.",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Cuéntanos tu experiencia en marketing",
          },
          {
            id: "proyectos_experiencia",
            label:
              "¿Has trabajado en algún proyecto, empresa o comunidad? Si es así, cuéntanos cuál.",
            tipo: "textarea",
            maxLength: 1500,
            placeholder: "Proyectos, empresas o comunidades en los que hayas participado",
          },
          {
            id: "herramientas",
            label:
              "¿Qué herramientas utilizas? (Canva, Photoshop, CapCut, Meta Ads, Google Ads, etc.).",
            tipo: "textarea",
            requerido: true,
            maxLength: 1000,
            placeholder: "Ej: Canva, Photoshop, CapCut, Meta Ads, Google Ads...",
          },
          {
            id: "archivos_marketing",
            label:
              "Portafolio o trabajos (opcional, hasta 5 archivos de 10 MB).",
            tipo: "archivos",
          },
          {
            id: "portafolio_web",
            label: "¿Tienes un portafolio web? Deja el link acá.",
            tipo: "url",
            maxLength: 300,
            placeholder: "https://tu-portafolio.com",
          },
          {
            id: "areas_marketing",
            label: "¿Qué áreas del marketing dominas?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1000,
            placeholder: "Ej: redes sociales, publicidad, diseño, contenido...",
          },
          {
            id: "redes_sociales",
            label:
              "¿Qué redes sociales manejas con mayor experiencia?",
            tipo: "text",
            requerido: true,
            maxLength: 300,
            placeholder: "Ej: Instagram, TikTok, YouTube...",
          },
          {
            id: "promocion_innovate",
            label: "¿Cómo promocionarías Innovate Academy?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Cuéntanos cómo darías a conocer la academia",
          },
          {
            id: "idea_alumnos",
            label: "Propón una idea para atraer nuevos alumnos.",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Comparte una idea concreta",
          },
          {
            id: "tipo_contenido",
            label:
              "¿Qué tipo de contenido sabes crear? (Vídeos, publicaciones, anuncios, diseños, etc.).",
            tipo: "textarea",
            requerido: true,
            maxLength: 1000,
            placeholder: "Ej: vídeos, publicaciones, anuncios, diseños...",
          },
        ],
      },
      {
        titulo: "3. Disponibilidad",
        campos: [
          {
            id: "horas_semanales",
            label: "¿Cuántas horas semanales puedes dedicar?",
            tipo: "radio",
            requerido: true,
            opciones: HORAS_SEMANALES,
          },
          {
            id: "horarios_disponibles",
            label: "¿Qué horarios tienes disponibles?",
            tipo: "textarea",
            requerido: true,
            maxLength: 500,
            placeholder: "Ej: tardes de lunes a viernes, fines de semana...",
          },
          {
            id: "reuniones_voz",
            label:
              "¿Puedes participar en reuniones de voz cuando sea necesario?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No", "A veces"],
          },
        ],
      },
    ],
  },

  Profesor: {
    secciones: [
      {
        titulo: "1. Información necesaria",
        campos: [
          {
            id: "email",
            label: "¿Cuál es tu correo / Gmail?",
            tipo: "email",
            requerido: true,
            maxLength: 160,
            autoComplete: "email",
            placeholder: "tu@ejemplo.com",
          },
          {
            id: "nombre",
            label: "¿Cuál es tu nombre completo?",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            autoComplete: "name",
            placeholder: "Tu nombre completo",
          },
          {
            id: "edad",
            label: "¿Qué edad tienes? (Solo mayores de 18 años).",
            tipo: "number",
            requerido: true,
            min: 18,
            max: 120,
            placeholder: "Ej: 21",
          },
          {
            id: "pais_zona",
            label: "¿De qué país eres y cuál es tu zona horaria?",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            placeholder: "Ej: España (GMT+1)",
          },
          {
            id: "discord",
            label: "¿Cuál es tu usuario de Discord?",
            tipo: "text",
            requerido: true,
            maxLength: 100,
            placeholder: "usuario#0000 o @usuario",
          },
        ],
      },
      {
        titulo: "2. Experiencia",
        campos: [
          {
            id: "lenguajes",
            label: "¿Qué lenguaje(s) de programación dominas?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1000,
            placeholder: "Ej: Python, JavaScript, C++...",
          },
          {
            id: "nivel_lenguajes",
            label: "¿Qué nivel tienes en cada lenguaje?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1200,
            placeholder: "Ej: Python - intermedio, JavaScript - avanzado",
          },
          {
            id: "tiempo_programando",
            label: "¿Cuánto tiempo llevas programando?",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            placeholder: "Ej: 3 años",
          },
          {
            id: "experiencia_ensenando",
            label: "¿Tienes experiencia enseñando programación?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No"],
          },
          {
            id: "experiencia_ensenando_detalle",
            label: "Si tienes experiencia enseñando, describe brevemente.",
            tipo: "textarea",
            maxLength: 1500,
            placeholder: "Cuéntanos qué has enseñado y a quién",
          },
        ],
      },
      {
        titulo: "3. Conocimientos",
        campos: [
          {
            id: "curso_ensenar",
            label: "¿Qué curso o lenguaje te gustaría enseñar?",
            tipo: "text",
            requerido: true,
            maxLength: 200,
            placeholder: "Ej: Python, HTML/CSS, JavaScript...",
          },
          {
            id: "temas_ensenar",
            label: "¿Qué temas puedes enseñar de ese lenguaje?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Describe los temas que dominas",
          },
          {
            id: "ejemplos_proyectos",
            label: "¿Puedes proporcionar ejemplos de proyectos realizados?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Describe proyectos que hayas hecho",
          },
          {
            id: "github_portafolio",
            label:
              "¿Tienes GitHub, portafolio o trabajos públicos? (Opcional).",
            tipo: "url",
            maxLength: 300,
            placeholder: "https://github.com/tu-usuario",
          },
        ],
      },
      {
        titulo: "4. Disponibilidad",
        campos: [
          {
            id: "horas_semanales",
            label: "¿Cuántas horas semanales puedes dedicar?",
            tipo: "radio",
            requerido: true,
            opciones: HORAS_SEMANALES,
          },
          {
            id: "horarios_disponibles",
            label: "¿Qué horarios tienes disponibles?",
            tipo: "textarea",
            requerido: true,
            maxLength: 500,
            placeholder: "Ej: tardes de lunes a viernes, fines de semana...",
          },
          {
            id: "llamadas",
            label:
              "¿Puedes realizar clases mediante llamadas de voz o videollamadas?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No"],
          },
        ],
      },
      {
        titulo: "5. Equipo",
        campos: [
          {
            id: "microfono",
            label: "¿Tienes un micrófono de buena calidad?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No"],
          },
          {
            id: "internet",
            label: "¿Tienes una conexión a internet estable?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No"],
          },
        ],
      },
      {
        titulo: "6. Motivación",
        campos: [
          {
            id: "motivacion_academia",
            label: "¿Por qué quieres formar parte de la academia?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Cuéntanos tu motivación",
          },
          {
            id: "motivacion_apto",
            label: "¿Por qué consideras que eres apto para enseñar?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Cuéntanos por qué serías un buen profesor",
          },
        ],
      },
    ],
  },

  Staff: {
    secciones: [
      {
        titulo: "1. Información personal",
        campos: [
          {
            id: "nombre",
            label: "Nombre completo.",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            autoComplete: "name",
            placeholder: "Tu nombre completo",
          },
          {
            id: "edad",
            label: "Edad.",
            tipo: "number",
            requerido: true,
            min: 1,
            max: 120,
            placeholder: "Ej: 19",
          },
          {
            id: "pais_zona",
            label: "País / Zona horaria.",
            tipo: "text",
            requerido: true,
            maxLength: 120,
            placeholder: "Ej: Argentina (GMT-3)",
          },
          {
            id: "discord",
            label: "Usuario de Discord.",
            tipo: "text",
            requerido: true,
            maxLength: 100,
            placeholder: "usuario#0000 o @usuario",
          },
          {
            id: "email",
            label: "Correo electrónico",
            tipo: "email",
            requerido: true,
            maxLength: 160,
            autoComplete: "email",
            placeholder: "tu@ejemplo.com",
          },
        ],
      },
      {
        titulo: "2. Experiencia",
        campos: [
          {
            id: "experiencia_staff",
            label:
              "¿Tienes experiencia como Staff o Moderador en alguna comunidad?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No"],
          },
          {
            id: "funciones_staff",
            label:
              "Si tienes experiencia, explica qué funciones realizabas.",
            tipo: "textarea",
            maxLength: 1500,
            placeholder: "Cuéntanos qué funciones realizabas",
          },
          {
            id: "bots_moderacion",
            label:
              "¿Has utilizado bots de moderación o herramientas de gestión?",
            tipo: "textarea",
            maxLength: 1000,
            placeholder: "Ej: bots de moderación, paneles de gestión...",
          },
          {
            id: "comunidades_previas",
            label:
              "¿En qué comunidades has participado anteriormente? (Opcional).",
            tipo: "textarea",
            maxLength: 1000,
            placeholder: "Comunidades o servidores en los que hayas participado",
          },
        ],
      },
      {
        titulo: "3. Conocimientos",
        campos: [
          {
            id: "nivel_conocimientos",
            label: "¿Cómo calificarías tus conocimientos?",
            tipo: "radio",
            requerido: true,
            opciones: ["Novato", "Intermedio", "Experimentado", "Profesional"],
          },
          {
            id: "discusion_miembros",
            label:
              "¿Cómo actuarías ante una discusión entre dos miembros?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Describe cómo mediarías la situación",
          },
          {
            id: "usuario_incumple",
            label:
              "¿Qué harías si un usuario incumple las normas repetidamente?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Describe tu procedimiento",
          },
          {
            id: "spam_raid",
            label:
              "¿Cómo manejarías una situación de spam, raid o comportamiento tóxico?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Explica cómo actuarías",
          },
          {
            id: "buen_staff",
            label: "¿Qué consideras que debe tener un buen Staff?",
            tipo: "textarea",
            requerido: true,
            maxLength: 1500,
            placeholder: "Comparte tu opinión",
          },
        ],
      },
      {
        titulo: "4. Disponibilidad",
        campos: [
          {
            id: "horas_semanales",
            label: "¿Cuántas horas semanales puedes dedicar?",
            tipo: "radio",
            requerido: true,
            opciones: HORAS_SEMANALES,
          },
          {
            id: "horarios_disponibles",
            label: "¿Qué horarios tienes disponibles?",
            tipo: "textarea",
            requerido: true,
            maxLength: 500,
            placeholder: "Ej: tardes de lunes a viernes, fines de semana...",
          },
          {
            id: "reuniones_equipo",
            label:
              "¿Puedes participar en reuniones del equipo cuando sea necesario?",
            tipo: "radio",
            requerido: true,
            opciones: ["Sí", "No", "A veces"],
          },
        ],
      },
    ],
  },
};
