import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "app", "lib", "chatbot", "data");
const SOURCES_DIR = join(ROOT, "app", "lib", "chatbot", "sources");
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

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
  "https://eorctlkxihvxynooadfg.supabase.co";
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ||
  "sb_publishable_TDXWsduFZhO_pEFinzozLg_u5_pqbJc";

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

function validarCurso(fila, indice) {
  const id = Number(fila?.id);
  const slug = String(fila?.slug ?? "").trim();
  const nombre = String(fila?.nombre ?? "").trim();
  const descripcion = String(fila?.descripcion ?? "").trim();
  const resultado = String(fila?.resultado ?? "").trim();
  const duracion = Number(fila?.duracion_meses);
  const precio = Number(fila?.precio);
  const orden = Number(fila?.orden ?? indice + 1);
  const dispo = fila?.dispo === true;
  const programas = Array.isArray(fila?.programas)
    ? fila.programas.map((programa) => String(programa).trim()).filter(Boolean)
    : null;
  const errores = [];

  if (!Number.isInteger(id) || id <= 0) errores.push("id");
  if (!/^[a-z0-9-]+$/.test(slug)) errores.push("slug");
  if (!nombre) errores.push("nombre");
  if (!descripcion) errores.push("descripcion");
  if (!resultado) errores.push("resultado");
  if (!Number.isInteger(duracion) || duracion <= 0) errores.push("duracion_meses");
  if (!Number.isFinite(precio) || precio < 0) errores.push("precio");
  if (!Number.isFinite(orden)) errores.push("orden");
  if (programas === null) errores.push("programas");

  if (errores.length > 0) {
    fail(
      `El curso ${slug || `#${indice + 1}`} tiene campos inválidos: ${errores.join(
        ", "
      )}.`
    );
  }

  return {
    id,
    slug,
    nombre,
    descripcion,
    resultado,
    duracion,
    precio,
    orden,
    dispo,
    programas,
  };
}

async function cargarCursos() {
  const endpoint = new URL("/rest/v1/cursos", SUPABASE_URL);

  endpoint.searchParams.set(
    "select",
    "id,slug,nombre,descripcion,duracion_meses,precio,resultado,programas,orden,profe_id,dispo,estado"
  );
  endpoint.searchParams.set("order", "orden.asc");

  let respuesta;

  try {
    respuesta = await fetch(endpoint, {
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${SUPABASE_KEY}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    fail(
      `No se pudo conectar con Supabase (${endpoint.origin}): ${error.message}`
    );
  }

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    fail(
      `Supabase respondió ${respuesta.status} al leer «cursos». ${detalle.slice(
        0,
        300
      )}`
    );
  }

  const filas = await respuesta.json().catch(() => null);

  if (!Array.isArray(filas)) {
    fail(
      "Supabase no devolvió una lista de cursos. Revisa la tabla «cursos» y sus permisos de lectura."
    );
  }

  if (filas.length === 0) {
    console.warn(
      "[chatbot] AVISO: Supabase no tiene cursos; el catálogo del chatbot aparecerá vacío."
    );
  }

  const cursos = filas.map(validarCurso).sort((a, b) => a.orden - b.orden);

  for (const campo of ["id", "slug"]) {
    const valores = new Set();

    for (const curso of cursos) {
      if (valores.has(curso[campo])) {
        fail(`Hay dos cursos con el mismo ${campo}: ${curso[campo]}.`);
      }

      valores.add(curso[campo]);
    }
  }

  const nombresVistos = new Set();

  for (const curso of cursos) {
    if (nombresVistos.has(curso.nombre)) {
      console.warn(
        `[chatbot] AVISO: hay más de un curso llamado «${curso.nombre}»; revisa el catálogo.`
      );
    }

    nombresVistos.add(curso.nombre);
  }

  return cursos;
}

function notaHtmlCss(notas) {
  const nota = notas?.["html-css"];

  if (!nota) {
    console.warn(
      "[chatbot] AVISO: no hay nota de pago de HTML / CSS; se omite esa entrada."
    );
    return null;
  }

  if (
    !nota.pago ||
    !Number.isInteger(nota.pago.mensualidades) ||
    nota.pago.mensualidades <= 0 ||
    !Number.isFinite(nota.pago.importeMensual) ||
    nota.pago.importeMensual < 0 ||
    !Number.isFinite(nota.pago.precioCompleto) ||
    nota.pago.precioCompleto < 0 ||
    !Number.isFinite(nota.pago.descuentoPct) ||
    nota.pago.descuentoPct < 0 ||
    nota.pago.descuentoPct > 100
  ) {
    console.warn(
      "[chatbot] AVISO: la nota de pago de HTML / CSS está incompleta; se omite esa entrada."
    );
    return null;
  }

  if (
    !Array.isArray(nota.preguntas) ||
    nota.preguntas.length === 0 ||
    !Array.isArray(nota.palabrasClave) ||
    nota.palabrasClave.length === 0
  ) {
    console.warn(
      "[chatbot] AVISO: la nota de HTML / CSS no tiene preguntas o palabras clave; se omite esa entrada."
    );
    return null;
  }

  return nota;
}

function validarPagoHtmlCss(curso, nota) {
  const totalMensual = nota.pago.importeMensual * nota.pago.mensualidades;
  const precioFinal =
    nota.pago.precioCompleto * (1 - nota.pago.descuentoPct / 100);

  if (Math.abs(totalMensual - nota.pago.precioCompleto) > 0.01) {
    console.warn(
      `[chatbot] AVISO: el plan de HTML / CSS no cuadra (${nota.pago.mensualidades} × ${euro(
        nota.pago.importeMensual
      )} no son ${euro(nota.pago.precioCompleto)}); se omite la entrada del plan de pago.`
    );
    return false;
  }

  if (Math.abs(precioFinal - curso.precio) > 0.01) {
    console.warn(
      `[chatbot] AVISO: el precio de HTML / CSS en Supabase (${euro(
        curso.precio
      )}) no coincide con el plan estático (${euro(
        precioFinal
      )}); se omite la entrada del plan de pago.`
    );
    return false;
  }

  return true;
}

function entradaCatalogo(cursos) {
  const cuantos = cursos.length === 1 ? "1 curso" : `${cursos.length} cursos`;
  const lineas = cursos.map(
    (curso) =>
      `• ${curso.nombre} (${curso.duracion} meses) — ${
        curso.dispo ? "disponible" : "no disponible ahora"
      }.`
  );

  return {
    id: "catalogo-cursos",
    categoria: "Cursos",
    preguntas: [
      "¿Qué cursos tenéis?",
      "¿Cuál es el catálogo de cursos?",
      "¿Qué puedo estudiar?",
    ],
    respuesta:
      cursos.length === 0
        ? "Ahora mismo no hay cursos publicados en el catálogo. Escríbenos a soporte y te avisamos cuando se abran nuevas plazas."
        : `Tenemos ${cuantos}:\n${lineas.join(
            "\n"
          )}\nLa disponibilidad y el precio exacto se muestran en cada ficha de «Cursos».`,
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

function entradaPreciosGenerales(cursos, nota) {
  const disponibles = cursos.filter((curso) => curso.dispo);
  const lineas = disponibles.map((curso) => {
    const extra =
      curso.slug === "html-css" && nota
        ? `; también en ${nota.pago.mensualidades} mensualidades de ${euro(
            nota.pago.importeMensual
          )}`
        : "";

    return `• ${curso.nombre}: ${euro(curso.precio)} (${curso.duracion} meses${extra}).`;
  });
  const resto =
    disponibles.length === cursos.length
      ? "Todos los cursos tienen matrícula abierta."
      : disponibles.length === 0
        ? "Ahora mismo no hay cursos con matrícula abierta."
        : "Los demás cursos no tienen matrícula abierta en este momento.";
  const respuesta =
    disponibles.length === 0
      ? `Cada ficha muestra el precio final con impuestos incluidos. ${resto} Los importes en dólares y pesos mexicanos que aparecen en algunas fichas son orientativos y dependen del cambio.`
      : `Cada ficha muestra el precio final con impuestos incluidos. Ahora mismo hay matrícula abierta en:\n${lineas.join(
          "\n"
        )}\n${resto} Los importes en dólares y pesos mexicanos que aparecen en algunas fichas son orientativos y dependen del cambio.`;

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

function entradaPrecioHtmlCss(curso, nota) {
  const totalMensual = nota.pago.importeMensual * nota.pago.mensualidades;
  const precioFinal =
    nota.pago.precioCompleto * (1 - nota.pago.descuentoPct / 100);

  return {
    id: "precio-html-css",
    categoria: "Cursos",
    preguntas: nota.preguntas,
    respuesta: `El curso de ${curso.nombre} dura ${curso.duracion} meses y cuesta ${euro(
      curso.precio
    )} (impuestos incluidos). Tiene dos opciones:\n• Pago mensual: ${euro(
      nota.pago.importeMensual
    )} al mes durante ${nota.pago.mensualidades} meses (${euro(
      totalMensual
    )} en total, sin descuento).\n• Pago completo: ${euro(
      nota.pago.precioCompleto
    )} con un ${nota.pago.descuentoPct} % de descuento, es decir, ${euro(
      precioFinal
    )}.\nLos importes en USD y MXN de la ficha son orientativos. Incluye clases en directo, seguimiento, proyecto final y certificado propio.`,
    palabrasClave: nota.palabrasClave,
    enlaces: nota.enlaces ?? [],
  };
}

function entradaPreciosPorCurso(cursos, nota) {
  const lineas = cursos.map((curso) => {
    const precio =
      curso.slug === "html-css" && nota
        ? `${euro(curso.precio)} al completo o ${nota.pago.mensualidades} mensualidades de ${euro(
            nota.pago.importeMensual
          )}`
        : euro(curso.precio);

    return `• ${curso.nombre}: ${precio} · ${curso.duracion} meses · ${
      curso.dispo ? "disponible" : "no disponible"
    }.`;
  });
  const disponibles = cursos.filter((curso) => curso.dispo).map((curso) => curso.nombre);
  const resumen =
    cursos.length === 0
      ? "Ahora mismo no hay cursos publicados en el catálogo."
      : disponibles.length === cursos.length
        ? "Todos los cursos tienen matrícula abierta ahora mismo."
        : disponibles.length === 0
          ? "Ahora mismo no hay matrícula abierta."
          : `Solo ${enumerar(disponibles)} ${
              disponibles.length === 1 ? "tiene" : "tienen"
            } matrícula abierta ahora mismo.`;

  return {
    id: "precios-por-curso",
    categoria: "Cursos",
    preguntas: [
      "¿Cuánto cuesta cada curso?",
      "¿Precio de Python?",
      "¿Precio de Java?",
      "¿Precio de SQL?",
      "¿Precio de Lua?",
      "¿Precio de C++?",
      "¿Precio de C#?",
      "¿Precio de Fundamentos de Programación?",
      "¿Precio de JavaScript?",
    ],
    respuesta: `Precios que muestra el catálogo (curso completo, impuestos incluidos):\n${lineas.join(
      "\n"
    )}\n${resumen}`,
    palabrasClave: [
      "precio python",
      "cuanto cuesta python",
      "precio java",
      "cuanto cuesta java",
      "precio sql",
      "cuanto cuesta sql",
      "precio lua",
      "cuanto cuesta lua",
      "precio c++",
      "cuanto cuesta c++",
      "precio c#",
      "cuanto cuesta c#",
      "precio fundamentos",
      "cuanto cuesta fundamentos",
      "precio javascript",
      "cuanto cuesta javascript",
      "precio por curso",
      "precio de los cursos",
    ],
    enlaces: [{ texto: "Ver precios en el catálogo", href: "/cursos" }],
  };
}

function entradaDuracion(cursos) {
  const grupos = new Map();

  for (const curso of cursos) {
    const nombres = grupos.get(curso.duracion) ?? [];
    nombres.push(curso.nombre);
    grupos.set(curso.duracion, nombres);
  }

  const lineas = [...grupos.entries()]
    .sort(([a], [b]) => a - b)
    .map(([meses, nombres]) => `• ${meses} meses: ${enumerar(nombres)}.`);
  const detalle =
    lineas.length > 0
      ? lineas.join("\n")
      : "Ahora mismo no hay cursos publicados en el catálogo.";

  return {
    id: "duracion-cursos",
    categoria: "Cursos",
    preguntas: ["¿Cuánto duran los cursos?", "¿Cuántos meses son?"],
    respuesta: `La duración depende del curso:\n${detalle}\nCada curso tiene dos sesiones por semana y termina con un proyecto final.`,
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
  const disponibles = cursos.filter((curso) => curso.dispo).map((curso) => curso.nombre);
  const cerrados = cursos.filter((curso) => !curso.dispo).map((curso) => curso.nombre);

  let respuesta;

  if (disponibles.length === 0) {
    respuesta =
      "Ahora mismo no hay cursos con matrícula abierta; todos aparecen como «No disponible» hasta que se abra una nueva cohorte. Las fechas de inicio se confirman en la ficha y por correo. Si te interesa un curso cerrado, escríbenos y te avisamos cuando haya plazas.";
  } else if (cerrados.length === 0) {
    respuesta = `Ahora mismo todos los cursos tienen matrícula abierta: ${enumerar(
      disponibles
    )}. Las fechas de inicio se confirman en la ficha y por correo.`;
  } else {
    respuesta = `Ahora mismo aparecen como disponibles ${enumerar(
      disponibles
    )}; el resto se muestra como «No disponible» hasta que se abra una nueva cohorte. Las fechas de inicio se confirman en la ficha y por correo. Si te interesa un curso cerrado, escríbenos y te avisamos cuando haya plazas.`;
  }

  return {
    id: "disponibilidad-cursos",
    categoria: "Cursos",
    preguntas: [
      "¿Cuándo empieza el próximo curso?",
      "¿Hay plazas disponibles?",
      "¿Por qué mi curso no está disponible?",
    ],
    respuesta,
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
      { texto: "Avisadme", href: "/soporte" },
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
    privacidad: `Usamos tus datos para gestionar la inscripción y el curso, facturación, soporte, candidaturas y, solo si lo autorizas, novedades. Para gestionarlo usamos Google Sheets y Gmail. Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a ${info.emailPrivacidad}. No hay delegado de protección de datos.`,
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
  const duracion = porId.get("duracion-cursos");
  const disponibilidad = porId.get("disponibilidad-cursos");
  const material = porId.get("material-necesario");

  for (const entrada of [
    catalogo,
    precios,
    preciosPorCurso,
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
  }

  for (const herramienta of new Set(cursos.flatMap((curso) => curso.programas))) {
    if (!material.respuesta.includes(herramienta)) {
      fail(`El material necesario no incluye la herramienta «${herramienta}».`);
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

async function main() {
  const cursos = await cargarCursos();
  const fuentesCursos = leerJson(
    join(SOURCES_DIR, "cursos-estaticos.json"),
    "sources/cursos-estaticos.json"
  );
  const nota = notaHtmlCss(fuentesCursos.notas);
  const cursoHtmlCss = cursos.find((curso) => curso.slug === "html-css");
  const notaValida =
    cursoHtmlCss && nota && validarPagoHtmlCss(cursoHtmlCss, nota) ? nota : null;

  for (const slug of Object.keys(fuentesCursos.notas ?? {})) {
    if (!cursos.some((curso) => curso.slug === slug)) {
      console.warn(
        `[chatbot] AVISO: la nota de «${slug}» no corresponde a ningún curso de Supabase; se ignora.`
      );
    }
  }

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
    "packs",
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

  const entradasCursos = [
    entradaCatalogo(cursos),
    entradaPreciosGenerales(cursos, notaValida),
    ...(cursoHtmlCss && notaValida
      ? [entradaPrecioHtmlCss(cursoHtmlCss, notaValida)]
      : []),
    entradaPreciosPorCurso(cursos, notaValida),
    estatica("packs"),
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
    `[chatbot] ${cursos.length} cursos leídos de Supabase; ${entradasCursos.length} entradas de cursos y ${archivoLegal.entradas.length} legales.`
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

main().catch((error) => {
  fail(error instanceof Error ? error.stack ?? error.message : String(error));
});
