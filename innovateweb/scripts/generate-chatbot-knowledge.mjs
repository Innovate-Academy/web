import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "app", "lib", "chatbot", "data");
const SOURCES_DIR = join(ROOT, "app", "lib", "chatbot", "sources");
const SEED_CATALOG_PATH = join(ROOT, "app", "lib", "seed-catalog.json");
const CHECK_ONLY = process.argv.includes("--check");
const VERSION = "2.0";
const HOY = new Date().toISOString().slice(0, 10);

/**
 * Carga los .env de Next sin depender de que el script se ejecute con Next.
 * Las variables ya definidas en el proceso tienen prioridad.
 */
function cargarEnv(nombre) {
  const ruta = join(ROOT, nombre);

  if (!existsSync(ruta)) return;

  for (const linea of readFileSync(ruta, "utf8").split(/\r?\n/)) {
    const coincidencia = linea.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);

    if (!coincidencia) continue;

    const [, clave, valorBruto] = coincidencia;

    if (process.env[clave] !== undefined) continue;

    let valor = valorBruto.trim();

    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }

    process.env[clave] = valor;
  }
}

cargarEnv(".env.local");
cargarEnv(".env.production");
cargarEnv(".env");

function fail(mensaje) {
  console.error(`\n[chatbot] ERROR: ${mensaje}\n`);
  process.exit(1);
}

function leerJson(ruta, etiqueta) {
  try {
    return JSON.parse(readFileSync(ruta, "utf8"));
  } catch (error) {
    fail(`No se pudo leer ${etiqueta} (${ruta}): ${error.message}`);
  }
}

function sinFechaDeActualizacion(texto) {
  try {
    const json = JSON.parse(texto);

    if (json && typeof json === "object") {
      delete json.actualizado;
    }

    return JSON.stringify(json);
  } catch {
    return texto;
  }
}

function escribirJson(ruta, contenido) {
  const texto = `${JSON.stringify(contenido, null, 2)}\n`;

  if (CHECK_ONLY) {
    let actual = "";

    try {
      actual = readFileSync(ruta, "utf8");
    } catch {
      actual = "";
    }

    if (sinFechaDeActualizacion(actual) !== sinFechaDeActualizacion(texto)) {
      fail(
        `El archivo ${ruta} no coincide con las fuentes. Ejecuta «pnpm chatbot:build».`
      );
    }

    return;
  }

  mkdirSync(dirname(ruta), { recursive: true });
  writeFileSync(ruta, texto, "utf8");
}

function euro(valor) {
  const numero = Math.round(Number(valor) * 100) / 100;

  if (!Number.isFinite(numero)) {
    fail(`No se puede formatear un precio inválido: ${valor}`);
  }

  const negativo = numero < 0;
  const [entero, decimales] = Math.abs(numero).toFixed(2).split(".");
  const enteroConMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const texto =
    decimales === "00"
      ? `${enteroConMiles} €`
      : `${enteroConMiles},${decimales} €`;

  return negativo ? `-${texto}` : texto;
}

function enumerar(items) {
  const limpios = items.map((item) => String(item).trim()).filter(Boolean);

  if (limpios.length === 0) return "";
  if (limpios.length === 1) return limpios[0];

  return `${limpios.slice(0, -1).join(", ")} y ${limpios[limpios.length - 1]}`;
}

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function fechaLarga(isoDate, timeZone = "Europe/Madrid") {
  const fecha = new Date(isoDate);

  if (Number.isNaN(fecha.getTime())) return isoDate;

  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(fecha)
    .reduce((acc, parte) => {
      if (parte.type !== "literal") acc[parte.type] = parte.value;
      return acc;
    }, {});

  return `${Number(partes.day)} de ${MESES[Number(partes.month) - 1]} de ${
    partes.year
  }`;
}

function validarEntrada(
  entrada,
  origen,
  { permitirSinRespuesta = false } = {}
) {
  if (!entrada || typeof entrada !== "object") {
    fail(`${origen}: hay una entrada que no es un objeto.`);
  }

  if (typeof entrada.id !== "string" || !entrada.id.trim()) {
    fail(`${origen}: una entrada no tiene «id».`);
  }

  if (typeof entrada.categoria !== "string" || !entrada.categoria.trim()) {
    fail(`${origen}: la entrada «${entrada.id}» no tiene «categoria».`);
  }

  if (!Array.isArray(entrada.preguntas) || entrada.preguntas.length === 0) {
    fail(`${origen}: la entrada «${entrada.id}» no tiene preguntas.`);
  }

  if (
    !Array.isArray(entrada.palabrasClave) ||
    entrada.palabrasClave.length === 0
  ) {
    fail(`${origen}: la entrada «${entrada.id}» no tiene palabras clave.`);
  }

  if (
    entrada.respuesta !== undefined &&
    (typeof entrada.respuesta !== "string" || !entrada.respuesta.trim())
  ) {
    fail(`${origen}: la respuesta de «${entrada.id}» está vacía.`);
  }

  if (!permitirSinRespuesta && !entrada.respuesta) {
    fail(`${origen}: la entrada «${entrada.id}» no tiene respuesta.`);
  }

  if (entrada.enlaces !== undefined) {
    if (!Array.isArray(entrada.enlaces)) {
      fail(`${origen}: los enlaces de «${entrada.id}» no son una lista.`);
    }

    for (const enlace of entrada.enlaces) {
      if (
        !enlace ||
        typeof enlace.texto !== "string" ||
        !enlace.texto.trim() ||
        typeof enlace.href !== "string" ||
        !enlace.href.trim()
      ) {
        fail(`${origen}: hay un enlace inválido en «${entrada.id}».`);
      }
    }
  }
}

function validarArchivoConocimiento(archivo, etiqueta, opciones) {
  if (!archivo || !Array.isArray(archivo.entradas)) {
    fail(`${etiqueta}: el archivo no contiene una lista «entradas».`);
  }

  for (const entrada of archivo.entradas) {
    validarEntrada(entrada, etiqueta, opciones);
  }

  return archivo;
}

function canCohortEnroll(cohort, now) {
  if (!cohort) return { canEnroll: false, reason: "closed" };
  if (cohort.status === "completa") return { canEnroll: false, reason: "full" };

  if (
    cohort.status === "en_curso" ||
    cohort.status === "finalizada" ||
    new Date(cohort.start_date).getTime() <= now.getTime()
  ) {
    return { canEnroll: false, reason: "started" };
  }

  if (
    cohort.status !== "abierta" ||
    (cohort.enrollment_close_at &&
      new Date(cohort.enrollment_close_at).getTime() <= now.getTime())
  ) {
    return { canEnroll: false, reason: "closed" };
  }

  const plazasLibres = Math.max(
    0,
    cohort.max_capacity - cohort.seats_confirmed - cohort.seats_reserved
  );

  if (plazasLibres <= 0) return { canEnroll: false, reason: "full" };

  return { canEnroll: true, reason: "ok" };
}

function validarCurso(fila, indice) {
  const id = Number(fila?.id);
  const slug = String(fila?.slug ?? "").trim();
  const nombre = String(fila?.title ?? "").trim();
  const descripcion = String(fila?.short_description ?? "").trim();
  const duracion = Number(fila?.duration_months);
  const precioCents = Number(fila?.price_cents);
  const orden = Number(fila?.sort_order ?? indice + 1);
  const estado = String(fila?.status ?? "").trim();
  const herramientas = Array.isArray(fila?.tools)
    ? fila.tools.map((tool) => String(tool).trim()).filter(Boolean)
    : null;
  const errores = [];

  if (!Number.isInteger(id) || id <= 0) errores.push("id");
  if (!/^[a-z0-9-]+$/.test(slug)) errores.push("slug");
  if (!nombre) errores.push("title");
  if (!descripcion) errores.push("short_description");
  if (!Number.isInteger(duracion) || duracion <= 0) errores.push("duration_months");
  if (!Number.isInteger(precioCents) || precioCents < 0) errores.push("price_cents");
  if (!Number.isFinite(orden)) errores.push("sort_order");
  if (!estado) errores.push("status");
  if (herramientas === null) errores.push("tools");

  if (errores.length > 0) {
    fail(
      `El curso ${slug || `#${indice + 1}`} tiene campos inválidos: ${errores.join(
        ", "
      )}.`
    );
  }

  return {
    ...fila,
    id,
    slug,
    nombre,
    descripcion,
    duracion,
    precioCents,
    orden,
    estado,
    programas: herramientas,
    is_pack: Boolean(fila.is_pack),
    pack_course_slugs: Array.isArray(fila.pack_course_slugs)
      ? fila.pack_course_slugs
      : [],
  };
}

function cargarCursos() {
  const catalogo = leerJson(SEED_CATALOG_PATH, "app/lib/seed-catalog.json");

  if (!Array.isArray(catalogo?.courses)) {
    fail("seed-catalog.json no contiene una lista «courses».");
  }

  if (!Array.isArray(catalogo?.cohorts)) {
    fail("seed-catalog.json no contiene una lista «cohorts».");
  }

  const now = new Date();
  const cursos = catalogo.courses
    .map(validarCurso)
    .filter((curso) => curso.estado === "publicado")
    .sort((a, b) => a.orden - b.orden);

  for (const campo of ["id", "slug"]) {
    const valores = new Set();

    for (const curso of cursos) {
      if (valores.has(curso[campo])) {
        fail(`Hay dos cursos con el mismo ${campo}: ${curso[campo]}.`);
      }

      valores.add(curso[campo]);
    }
  }

  const slugs = new Set(cursos.map((curso) => curso.slug));

  for (const curso of cursos) {
    if (curso.is_pack) {
      for (const slugIncluido of curso.pack_course_slugs) {
        if (!slugs.has(slugIncluido)) {
          fail(
            `El pack «${curso.slug}» incluye un curso inexistente: «${slugIncluido}».`
          );
        }
      }
    }
  }

  const cohortsByCourse = new Map();
  const cohortIds = new Set();

  for (const cohort of catalogo.cohorts) {
    if (!cohort || typeof cohort.id !== "string" || !cohort.id) {
      fail("Hay una cohorte sin id en seed-catalog.json.");
    }

    if (cohortIds.has(cohort.id)) {
      fail(`Hay dos cohortes con el mismo id: ${cohort.id}.`);
    }

    cohortIds.add(cohort.id);

    const lista = cohortsByCourse.get(cohort.course_id) ?? [];
    lista.push(cohort);
    cohortsByCourse.set(cohort.course_id, lista);
  }

  const resultado = cursos.map((curso) => {
    const cohorts = (cohortsByCourse.get(curso.id) ?? []).sort(
      (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
    );
    const nextCohort =
      cohorts.find((cohort) => canCohortEnroll(cohort, now).canEnroll) ??
      cohorts[0] ??
      null;
    const dispo = nextCohort
      ? canCohortEnroll(nextCohort, now).canEnroll
      : false;
    const precioCents = nextCohort?.final_price_cents ?? curso.precioCents;

    return {
      ...curso,
      cohorts,
      nextCohort,
      dispo,
      precioCents,
      precio: precioCents / 100,
    };
  });

  if (resultado.length === 0) {
    fail("seed-catalog.json no tiene cursos publicados.");
  }

  return resultado;
}

function entradaCatalogo(cursos) {
  const base = cursos.filter((curso) => !curso.is_pack);
  const packs = cursos.filter((curso) => curso.is_pack);
  const cuantos = `${base.length} ${base.length === 1 ? "curso" : "cursos"}${
    packs.length > 0
      ? ` y ${packs.length} ${packs.length === 1 ? "pack" : "packs"}`
      : ""
  }`;
  const lineas = base.map(
    (curso) =>
      `• ${curso.nombre} (${curso.duracion} meses) — ${
        curso.dispo ? "disponible" : "no disponible ahora"
      }.`
  );
  const lineaPacks =
    packs.length > 0
      ? `\nPacks con un 15 % de ahorro: ${enumerar(
          packs.map((pack) => pack.nombre)
        )}.`
      : "";

  return {
    id: "catalogo-cursos",
    categoria: "Cursos",
    preguntas: [
      "¿Qué cursos tenéis?",
      "¿Cuál es el catálogo de cursos?",
      "¿Qué puedo estudiar?",
    ],
    respuesta: `Tenemos ${cuantos}:\n${lineas.join(
      "\n"
    )}${lineaPacks}\nLa disponibilidad, el próximo inicio y el precio exacto se muestran en cada ficha de «Cursos».`,
    palabrasClave: [
      "que cursos teneis",
      "catalogo",
      "catalogo de cursos",
      "lista de cursos",
      "que puedo estudiar",
      "cursos disponibles",
      "cursos de programacion",
      "cursos de videojuegos",
    ],
    enlaces: [{ texto: "Ver todos los cursos", href: "/cursos" }],
  };
}

function entradaPreciosGenerales(cursos) {
  const disponibles = cursos.filter((curso) => curso.dispo);
  const base = disponibles.filter((curso) => !curso.is_pack);
  const packs = disponibles.filter((curso) => curso.is_pack);
  const lineasBase = base.map(
    (curso) =>
      `• ${curso.nombre}: ${euro(curso.precio)} (${curso.duracion} meses).`
  );
  const lineasPacks = packs.map(
    (pack) =>
      `• ${pack.nombre}: ${euro(pack.precio)} (${pack.duracion} meses acumulados).`
  );
  const bloques = [];
  if (lineasBase.length > 0) {
    bloques.push(lineasBase.join("\n"));
  }
  if (lineasPacks.length > 0) {
    bloques.push(`Packs con un 15 % de ahorro:\n${lineasPacks.join("\n")}`);
  }

  const resto =
    disponibles.length === cursos.length
      ? "Todos los cursos y packs tienen matrícula abierta."
      : disponibles.length === 0
        ? "Ahora mismo no hay cursos ni packs con matrícula abierta."
        : "Los demás cursos y packs no tienen matrícula abierta en este momento.";
  const respuesta =
    disponibles.length === 0
      ? `Cada ficha muestra el precio final con impuestos incluidos. ${resto} El pago es único por curso completo o pack a través de Stripe Checkout.`
      : `Precios de curso completo o pack, impuestos incluidos:\n${bloques.join(
          "\n"
        )}\n${resto} El pago es único por curso completo o pack a través de Stripe Checkout.`;

  return {
    id: "precios-generales",
    categoria: "Cursos",
    preguntas: [
      "¿Cuánto cuestan los cursos?",
      "¿Cuál es el precio?",
      "¿Qué precio tiene la matrícula?",
    ],
    respuesta,
    palabrasClave: [
      "cuanto cuesta",
      "cuanto cuestan",
      "precio",
      "precios",
      "coste",
      "tarifa",
      "matricula precio",
      "pagar",
      "euros",
    ],
    enlaces: [{ texto: "Ver precios en el catálogo", href: "/cursos" }],
  };
}

function entradaPrecioHtmlCss(curso) {
  const disponibilidad = curso.dispo
    ? "Tiene matrícula abierta."
    : "Ahora mismo no tiene matrícula abierta; consulta la ficha.";
  const inicio =
    curso.nextCohort && curso.nextCohort.start_date
      ? ` Próximo inicio: ${fechaLarga(
          curso.nextCohort.start_date,
          curso.nextCohort.timezone
        )}.`
      : "";

  return {
    id: "precio-html-css",
    categoria: "Cursos",
    preguntas: [
      "¿Cuánto cuesta HTML / CSS?",
      "¿Precio del curso de HTML y CSS?",
    ],
    respuesta: `El curso de ${curso.nombre} dura ${curso.duracion} meses y cuesta ${euro(
      curso.precio
    )} (impuestos incluidos). El pago es único por el curso completo a través de Stripe Checkout.${inicio} ${disponibilidad} Incluye clases en directo por Google Meet, seguimiento, proyecto final y certificado propio (no es un título oficial).`,
    palabrasClave: [
      "cuanto cuesta html",
      "cuanto cuesta css",
      "cuanto cuesta html css",
      "precio html",
      "precio css",
      "precio html css",
      "html css precio",
    ],
    enlaces: [{ texto: "Ver ficha de HTML / CSS", href: `/curso?c=${curso.slug}` }],
  };
}

function entradaPreciosPorCurso(cursos) {
  const lineas = cursos.map((curso) => {
    const duracion = curso.is_pack
      ? `${curso.duracion} meses acumulados`
      : `${curso.duracion} meses`;

    return `• ${curso.nombre}: ${euro(curso.precio)} · ${duracion} · ${
      curso.dispo ? "disponible" : "no disponible"
    }.`;
  });
  const disponibles = cursos
    .filter((curso) => curso.dispo)
    .map((curso) => curso.nombre);
  const resumen =
    disponibles.length === cursos.length
      ? "Todos los cursos y packs tienen matrícula abierta ahora mismo."
      : disponibles.length === 0
        ? "Ahora mismo no hay matrícula abierta."
        : `Solo ${enumerar(disponibles)} ${
            disponibles.length === 1 ? "tiene" : "tienen"
          } matrícula abierta ahora mismo.`;

  const preguntas = [
    "¿Cuánto cuesta cada curso?",
    ...cursos
      .filter((curso) => curso.slug !== "html-css")
      .map((curso) => `¿Precio de ${curso.nombre}?`),
  ];
  const palabrasClave = [
    "precio por curso",
    "precio de los cursos",
    "precio de cada curso",
    ...cursos
      .filter((curso) => curso.slug !== "html-css")
      .flatMap((curso) => {
        const nombre = curso.nombre.toLowerCase();
        return [`precio ${nombre}`, `cuanto cuesta ${nombre}`];
      }),
  ];

  return {
    id: "precios-por-curso",
    categoria: "Cursos",
    preguntas: [...new Set(preguntas)],
    respuesta: `Precios que muestra el catálogo (pago único, impuestos incluidos):\n${lineas.join(
      "\n"
    )}\n${resumen}`,
    palabrasClave: [...new Set(palabrasClave)],
    enlaces: [{ texto: "Ver precios en el catálogo", href: "/cursos" }],
  };
}

function entradaPacks(cursos) {
  const packs = cursos.filter((curso) => curso.is_pack);

  if (packs.length === 0) {
    return {
      id: "packs",
      categoria: "Cursos",
      preguntas: [
        "¿Qué packs tenéis?",
        "¿Hay descuento por varios cursos?",
        "¿Cómo funcionan los packs?",
      ],
      respuesta:
        "Ahora mismo no hay packs publicados en el catálogo. Puedes consultar los cursos disponibles en «Cursos».",
      palabrasClave: [
        "packs",
        "pack",
        "descuento por varios cursos",
        "web starter",
        "backend starter",
        "creador de juegos",
        "ahorro",
        "varios cursos",
      ],
      enlaces: [{ texto: "Ver cursos", href: "/cursos" }],
    };
  }

  const descuento = packs[0].pack_discount_pct ?? 15;
  const lineas = packs.map((pack) => {
    const incluidos = pack.pack_course_slugs
      .map((slug) => cursos.find((curso) => curso.slug === slug)?.nombre ?? slug)
      .join(" + ");

    return `• ${pack.nombre}: ${incluidos} — ${euro(pack.precio)} (${pack.duracion} meses acumulados, ${pack.pack_discount_pct} % de ahorro).`;
  });

  return {
    id: "packs",
    categoria: "Cursos",
    preguntas: [
      "¿Qué packs tenéis?",
      "¿Hay descuento por varios cursos?",
      "¿Cómo funcionan los packs?",
    ],
    respuesta: `Hay ${packs.length} packs con un ${descuento} % de ahorro sobre los cursos incluidos:\n${lineas.join(
      "\n"
    )}\nEl pago es único por el pack completo a través de Stripe Checkout. Al matricularte se genera una matrícula independiente por cada curso incluido, con su propia cohorte y su propio acceso en «Mi Curso».`,
    palabrasClave: [
      "packs",
      "pack",
      "descuento",
      "descuento por varios cursos",
      "web starter",
      "backend starter",
      "creador de juegos",
      "ahorro",
      "varios cursos",
    ],
    enlaces: [{ texto: "Ver packs en el catálogo", href: "/cursos" }],
  };
}

function entradaDuracion(cursos) {
  const grupos = new Map();

  for (const curso of cursos) {
    const nombres = grupos.get(curso.duracion) ?? [];
    nombres.push(
      curso.is_pack ? `${curso.nombre} (pack, acumulados)` : curso.nombre
    );
    grupos.set(curso.duracion, nombres);
  }

  const lineas = [...grupos.entries()]
    .sort(([a], [b]) => a - b)
    .map(([meses, nombres]) => `• ${meses} meses: ${enumerar(nombres)}.`);

  return {
    id: "duracion-cursos",
    categoria: "Cursos",
    preguntas: ["¿Cuánto duran los cursos?", "¿Cuántos meses son?"],
    respuesta: `La duración depende del curso:\n${lineas.join(
      "\n"
    )}\nCada curso tiene dos sesiones por semana y termina con un proyecto final. Los packs acumulan la duración de sus cursos incluidos.`,
    palabrasClave: [
      "cuanto duran",
      "cuanto dura",
      "dura",
      "duran",
      "duracion",
      "meses",
      "semanas",
      "cuanto tiempo",
    ],
  };
}

function entradaMaterial(cursos) {
  const herramientas = [
    ...new Set(cursos.flatMap((curso) => curso.programas)),
  ];
  const lista = herramientas.length > 0 ? `: ${enumerar(herramientas)}` : "";

  return {
    id: "material-necesario",
    categoria: "Cursos",
    preguntas: [
      "¿Qué material necesito?",
      "¿Hay que comprar algún programa?",
    ],
    respuesta: `Solo necesitas un ordenador con conexión a internet. Las herramientas que usamos son gratuitas y se indican en cada ficha${lista}. No incluimos ni vendemos equipos.`,
    palabrasClave: [
      "material",
      "herramientas",
      "programas",
      "software",
      "ordenador",
      "vs code",
      "git",
      "comprar",
      "que necesito para el curso",
      "necesito para el curso",
      "material del curso",
      "que herramientas necesito",
      "herramientas necesito",
      "que necesito",
    ],
  };
}

function entradaDisponibilidad(cursos) {
  const disponibles = cursos.filter((curso) => curso.dispo);
  const cerrados = cursos.filter((curso) => !curso.dispo);
  const nombresDisponibles = disponibles.map((curso) => curso.nombre);
  const nombresCerrados = cerrados.map((curso) => curso.nombre);
  const cohortes = disponibles
    .map((curso) => curso.nextCohort)
    .filter(Boolean);
  const fechas = [
    ...new Set(cohortes.map((cohorte) => cohorte.start_date).filter(Boolean)),
  ].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
  const horarios = [
    ...new Set(
      cohortes.map((cohorte) => cohorte.schedule_text).filter(Boolean)
    ),
  ];
  const zonas = [
    ...new Set(cohortes.map((cohorte) => cohorte.timezone).filter(Boolean)),
  ];
  const primeraFecha = fechas[0]
    ? fechaLarga(fechas[0], zonas[0] ?? "Europe/Madrid")
    : "";
  const ultimaFecha = fechas.at(-1)
    ? fechaLarga(fechas.at(-1), zonas[0] ?? "Europe/Madrid")
    : "";
  const rangoFechas =
    fechas.length === 0
      ? ""
      : fechas.length === 1
        ? `Próximo inicio: ${primeraFecha}.`
        : `Próximos inicios: del ${primeraFecha} al ${ultimaFecha}.`;
  const detalleHorario =
    horarios.length > 0
      ? ` Horario de las cohortes: ${enumerar(horarios)}${
          zonas.length > 0 ? ` (${enumerar(zonas)})` : ""
        }.`
      : "";

  let respuesta;

  if (disponibles.length === 0) {
    respuesta =
      "Ahora mismo no hay cursos ni packs con matrícula abierta; las fichas muestran «Avísame de la próxima» hasta que se abra una nueva cohorte. Si te interesa un curso cerrado, escríbenos y te avisamos cuando haya plazas.";
  } else if (cerrados.length === 0) {
    respuesta = `Ahora mismo todos los cursos y packs tienen matrícula abierta: ${enumerar(
      nombresDisponibles
    )}. ${rangoFechas}${detalleHorario} La plaza se confirma al instante cuando Stripe verifica el pago.`;
  } else {
    respuesta = `Ahora mismo tienen matrícula abierta ${enumerar(
      nombresDisponibles
    )}; ${enumerar(
      nombresCerrados
    )} no ${
      nombresCerrados.length === 1 ? "tiene" : "tienen"
    } plazas disponibles ahora mismo. ${rangoFechas}${detalleHorario} Si te interesa un curso cerrado, escríbenos y te avisamos cuando haya plazas.`;
  }

  return {
    id: "disponibilidad-cursos",
    categoria: "Cursos",
    preguntas: [
      "¿Cuándo empieza el próximo curso?",
      "¿Hay plazas disponibles?",
      "¿Por qué mi curso no está disponible?",
    ],
    respuesta: respuesta.replace(/\s+/g, " ").trim(),
    palabrasClave: [
      "cuando empieza",
      "proxima cohorte",
      "fecha de inicio",
      "plazas disponibles",
      "no disponible",
      "disponibilidad",
      "abierto",
      "cerrado",
    ],
    enlaces: [
      { texto: "Ver disponibilidad", href: "/cursos" },
      { texto: "Escribir a soporte", href: "/soporte" },
    ],
  };
}

function resolverLegalInfo() {
  const base = leerJson(join(ROOT, "app", "lib", "legal-info.json"), "legal-info.json");

  function envOr(valor, defecto) {
    const limpio = typeof valor === "string" ? valor.trim() : "";
    return limpio || defecto || "";
  }

  const info = {
    ...base,
    titular: envOr(process.env.NEXT_PUBLIC_LEGAL_TITULAR, base.titular),
    nif: envOr(process.env.NEXT_PUBLIC_LEGAL_NIF, base.nif),
    domicilio: envOr(process.env.NEXT_PUBLIC_LEGAL_DOMICILIO, base.domicilio),
    comunidad: envOr(process.env.NEXT_PUBLIC_LEGAL_COMUNIDAD, base.comunidad),
    email: envOr(process.env.NEXT_PUBLIC_SUPPORT_EMAIL, base.email),
    emailAdmin: envOr(process.env.NEXT_PUBLIC_ADMIN_EMAIL, base.emailAdmin),
    emailPrivacidad: envOr(
      process.env.NEXT_PUBLIC_PRIVACY_EMAIL,
      base.emailPrivacidad
    ),
    web: envOr(process.env.NEXT_PUBLIC_APP_URL, base.web),
  };

  const camposTitular = ["titular", "nif", "domicilio"];
  const informados = camposTitular.filter((campo) => info[campo]);

  if (informados.length > 0 && informados.length < camposTitular.length) {
    fail(
      `Los datos legales están incompletos: ${camposTitular
        .map((campo) => `${campo}=${info[campo] || "vacío"}`)
        .join(", ")}. Configura titular, NIF y domicilio juntos o deja los tres vacíos.`
    );
  }

  for (const campo of ["email", "emailAdmin", "emailPrivacidad"]) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(info[campo])) {
      fail(`El correo legal «${campo}» no es válido: ${info[campo]}`);
    }
  }

  if (!/^https?:\/\//.test(info.web)) {
    fail(`La URL legal «web» no es válida: ${info.web}`);
  }

  return info;
}

function respuestaAvisoLegal(info) {
  if (!info.titular || !info.nif || !info.domicilio) {
    return "Los datos del titular, el NIF, el domicilio y la información legal están en la página de «Aviso legal». Si necesitas algún dato para una factura o reclamación, también puedes pedirlo por soporte.";
  }

  const comunidad = info.comunidad
    ? ` Comunidad autónoma: ${info.comunidad}.`
    : "";

  return `El titular de la web es ${info.titular} (NIF ${info.nif}), con domicilio en ${info.domicilio}.${comunidad} Puedes consultar el aviso legal completo en la página «Aviso legal». Si necesitas algún dato para una factura o reclamación, también puedes pedirlo por soporte.`;
}

function respuestaUbicacion(info) {
  if (!info.domicilio) {
    return "La academia es online y se imparte en español. El domicilio legal y los datos del titular están en el «Aviso legal»; si necesitas una dirección concreta para una factura o reclamación, pídela por soporte.";
  }

  return `La academia es online y se imparte en español. El domicilio legal es ${info.domicilio}. Puedes consultar los datos del titular en el «Aviso legal»; si necesitas una dirección concreta para una factura o reclamación, pídela por soporte.`;
}

function generarLegal(info) {
  const fuente = validarArchivoConocimiento(
    leerJson(join(SOURCES_DIR, "legal.json"), "sources/legal.json"),
    "sources/legal.json",
    { permitirSinRespuesta: true }
  );
  const respuestas = {
    privacidad: `Usamos tus datos para gestionar la inscripción y el curso, facturación, soporte, candidaturas y, solo si lo autorizas, novedades. Para el acceso, las clases, las comunicaciones y la gestión usamos Google (Google Sign-In, Gmail, Google Meet, Google Sheets/Apps Script, Google Analytics 4 y Google Tag Manager), Supabase y Vercel; el pago con tarjeta se procesa en Stripe Checkout y no almacenamos datos de tarjeta. Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${info.emailPrivacidad}. No hay delegado de protección de datos.`,
    "aviso-legal": respuestaAvisoLegal(info),
    newsletter: `Solo enviamos novedades si das tu consentimiento, y puedes retirarlo cuando quieras. Para darte de baja, usa el enlace del propio correo o escríbenos a ${info.emailPrivacidad}.`,
    ubicacion: respuestaUbicacion(info),
  };
  const entradas = fuente.entradas.map((entrada) => {
    const respuesta = respuestas[entrada.id];

    if (!respuesta) {
      fail(`No hay respuesta generada para la entrada legal «${entrada.id}».`);
    }

    return { ...entrada, respuesta };
  });

  for (const id of Object.keys(respuestas)) {
    if (!entradas.some((entrada) => entrada.id === id)) {
      fail(`Falta la entrada legal «${id}» en sources/legal.json.`);
    }
  }

  return { version: VERSION, actualizado: HOY, entradas };
}

function validarCobertura(cursos, entradas) {
  const porId = new Map(entradas.map((entrada) => [entrada.id, entrada]));
  const catalogo = porId.get("catalogo-cursos");
  const precios = porId.get("precios-generales");
  const preciosPorCurso = porId.get("precios-por-curso");
  const packs = porId.get("packs");
  const duracion = porId.get("duracion-cursos");
  const disponibilidad = porId.get("disponibilidad-cursos");
  const material = porId.get("material-necesario");

  for (const entrada of [
    catalogo,
    precios,
    preciosPorCurso,
    packs,
    duracion,
    disponibilidad,
    material,
  ]) {
    if (!entrada) {
      fail("Falta una entrada generada de cursos.");
    }
  }

  for (const curso of cursos) {
    if (!catalogo.respuesta.includes(curso.nombre)) {
      fail(`El catálogo no incluye «${curso.nombre}».`);
    }

    if (!preciosPorCurso.respuesta.includes(curso.nombre)) {
      fail(`La lista de precios no incluye «${curso.nombre}».`);
    }

    if (!preciosPorCurso.respuesta.includes(euro(curso.precio))) {
      fail(`La lista de precios no incluye el importe de «${curso.nombre}».`);
    }

    if (!duracion.respuesta.includes(curso.nombre)) {
      fail(`La lista de duraciones no incluye «${curso.nombre}».`);
    }

    if (curso.dispo && !precios.respuesta.includes(curso.nombre)) {
      fail(`Los precios generales no incluyen el curso disponible «${curso.nombre}».`);
    }

    if (curso.dispo && !disponibilidad.respuesta.includes(curso.nombre)) {
      fail(`La disponibilidad no incluye el curso abierto «${curso.nombre}».`);
    }

    if (curso.is_pack) {
      if (!packs.respuesta.includes(curso.nombre)) {
        fail(`La entrada de packs no incluye «${curso.nombre}».`);
      }

      if (!packs.respuesta.includes(euro(curso.precio))) {
        fail(`La entrada de packs no incluye el importe de «${curso.nombre}».`);
      }
    }
  }

  for (const herramienta of new Set(cursos.flatMap((curso) => curso.programas))) {
    if (!material.respuesta.includes(herramienta)) {
      fail(`El material necesario no incluye la herramienta «${herramienta}».`);
    }
  }

  const htmlCss = cursos.find((curso) => curso.slug === "html-css");

  if (htmlCss) {
    const entradaHtmlCss = porId.get("precio-html-css");

    if (!entradaHtmlCss) {
      fail("Falta la entrada de precio de HTML / CSS.");
    }

    if (!entradaHtmlCss.respuesta.includes(euro(htmlCss.precio))) {
      fail("La entrada de HTML / CSS no incluye su precio actual.");
    }

    if (!entradaHtmlCss.respuesta.includes(`${htmlCss.duracion} meses`)) {
      fail("La entrada de HTML / CSS no incluye su duración actual.");
    }
  }
}

function validarIds(archivos) {
  const vistos = new Set();

  for (const { etiqueta, archivo } of archivos) {
    for (const entrada of archivo.entradas) {
      if (vistos.has(entrada.id)) {
        fail(`ID duplicado en el chatbot: «${entrada.id}» (${etiqueta}).`);
      }

      vistos.add(entrada.id);
    }
  }

  return vistos.size;
}

function main() {
  const cursos = cargarCursos();
  const fuentesCursos = leerJson(
    join(SOURCES_DIR, "cursos-estaticos.json"),
    "sources/cursos-estaticos.json"
  );
  const estaticas = new Map();

  for (const entrada of fuentesCursos.entradas ?? []) {
    validarEntrada(entrada, "sources/cursos-estaticos.json");

    if (estaticas.has(entrada.id)) {
      fail(`Entrada estática duplicada: «${entrada.id}».`);
    }

    estaticas.set(entrada.id, entrada);
  }

  function estatica(id) {
    const entrada = estaticas.get(id);

    if (!entrada) {
      fail(`Falta la entrada estática «${id}» en sources/cursos-estaticos.json.`);
    }

    return entrada;
  }

  const idsEstaticos = [
    "niveles-requisitos",
    "certificado",
    "grupos-plazas",
    "profesorado",
    "grabaciones",
    "que-curso-elegir",
  ];

  for (const id of idsEstaticos) {
    estatica(id);
  }

  for (const id of estaticas.keys()) {
    if (!idsEstaticos.includes(id)) {
      fail(
        `La entrada estática «${id}» no se usa. Revisa sources/cursos-estaticos.json.`
      );
    }
  }

  const cursoHtmlCss = cursos.find((curso) => curso.slug === "html-css");
  const entradasCursos = [
    entradaCatalogo(cursos),
    entradaPreciosGenerales(cursos),
    ...(cursoHtmlCss ? [entradaPrecioHtmlCss(cursoHtmlCss)] : []),
    entradaPreciosPorCurso(cursos),
    entradaPacks(cursos),
    entradaDuracion(cursos),
    estatica("niveles-requisitos"),
    estatica("certificado"),
    estatica("grupos-plazas"),
    estatica("profesorado"),
    estatica("grabaciones"),
    entradaMaterial(cursos),
    estatica("que-curso-elegir"),
    entradaDisponibilidad(cursos),
  ];
  const archivoCursos = {
    version: VERSION,
    actualizado: HOY,
    entradas: entradasCursos,
  };

  validarCobertura(cursos, entradasCursos);

  const infoLegal = resolverLegalInfo();
  const archivoLegal = generarLegal(infoLegal);

  const general = validarArchivoConocimiento(
    leerJson(join(DATA_DIR, "general.json"), "data/general.json"),
    "data/general.json"
  );
  const matricula = validarArchivoConocimiento(
    leerJson(join(DATA_DIR, "matricula.json"), "data/matricula.json"),
    "data/matricula.json"
  );
  const soporte = validarArchivoConocimiento(
    leerJson(join(DATA_DIR, "soporte.json"), "data/soporte.json"),
    "data/soporte.json"
  );
  const totalEntradas = validarIds([
    { etiqueta: "general.json", archivo: general },
    { etiqueta: "cursos.json", archivo: archivoCursos },
    { etiqueta: "matricula.json", archivo: matricula },
    { etiqueta: "soporte.json", archivo: soporte },
    { etiqueta: "legal.json", archivo: archivoLegal },
  ]);

  escribirJson(join(DATA_DIR, "cursos.json"), archivoCursos);
  escribirJson(join(DATA_DIR, "legal.json"), archivoLegal);

  console.log(
    `[chatbot] ${cursos.length} cursos y packs leídos de seed-catalog.json; ${entradasCursos.length} entradas de cursos y ${archivoLegal.entradas.length} legales.`
  );
  console.log(
    `[chatbot] Validación correcta: ${totalEntradas} entradas en total, sin IDs duplicados.`
  );
  console.log(
    CHECK_ONLY
      ? "[chatbot] Los archivos generados están actualizados."
      : "[chatbot] Archivos generados: app/lib/chatbot/data/cursos.json y legal.json."
  );
}

try {
  main();
} catch (error) {
  fail(error instanceof Error ? error.stack ?? error.message : String(error));
}
