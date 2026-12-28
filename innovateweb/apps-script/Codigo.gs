/**
 * Innovate Academy — Backend de Google
 * -------------------------------------
 * Este script guarda las inscripciones en una hoja de Google y envía todos
 * los correos con Gmail.
 *
 * Instalación (una sola vez): ver GOOGLE_SETUP.md en el repositorio.
 */

const ADMIN_EMAILS = [
  "alec.alvarez.lobato@gmail.com",
  "innovatesoporte2026@gmail.com",
  // Cuenta de prueba con acceso al panel. Quitar cuando termine la prueba.
  "jeanx9022@gmail.com",
];

// Debe coincidir con GOOGLE_SCRIPT_KEY del sitio web.
const API_KEY = "innovate-academy-google-key";

// Debe coincidir con NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_ANON_KEY
// del sitio web. La clave publicable puede usarse en el cliente, pero solo
// permite leer lo que las políticas RLS dejan ver.
const SUPABASE_URL = "https://eorctlkxihvxynooadfg.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_TDXWsduFZhO_pEFinzozLg_u5_pqbJc";
const PROFESORES_CACHE_KEY = "profesores_emails";
const PROFESORES_CACHE_SEGUNDOS = 60;

const SHEET_TITLE = "Innovate Academy — Inscripciones";
const SHEET_PROP = "INSCRIPCIONES_SHEET_ID";
const TAB_NAME = "Inscripciones";
const HEADERS = [
  "ID",
  "Fecha",
  "Nombre",
  "Correo",
  "Curso",
  "Slug",
  "Estado",
  "Actualizado",
];

const ESTADOS = {
  ESPERA: "En espera",
  CURSANDO: "Cursando",
  COMPLETADO: "Completado",
};

/* ------------------------------------------------------------------ */
/* Instalación                                                         */
/* ------------------------------------------------------------------ */

/**
 * Ejecuta esta función una vez desde el editor de Apps Script.
 * Crea la hoja de cálculo, guarda su ID y envía el enlace a los admins.
 */
function setup() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty(SHEET_PROP);
  let ss = null;

  if (id) {
    try {
      ss = SpreadsheetApp.openById(id);
    } catch (err) {
      ss = null;
    }
  }

  if (!ss) {
    ss = SpreadsheetApp.create(SHEET_TITLE);
    id = ss.getId();
    props.setProperty(SHEET_PROP, id);
  }

  let sheet = ss.getSheetByName(TAB_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(TAB_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange("A:H").setNumberFormat("@");
  }

  MailApp.sendEmail({
    to: ADMIN_EMAILS.join(","),
    subject: "Innovate Academy — Hoja de inscripciones creada",
    htmlBody:
      "<p>La hoja de inscripciones ya está lista.</p>" +
      '<p><a href="' +
      ss.getUrl() +
      '">Abrir Google Sheet</a></p>',
  });

  return ss.getUrl();
}

/* ------------------------------------------------------------------ */
/* API                                                                 */
/* ------------------------------------------------------------------ */

function doPost(e) {
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || "{}");

    if (data.key !== API_KEY) {
      return json_({ ok: false, error: "No autorizado." });
    }

    switch (data.action) {
      case "enroll":
        return json_(enroll_(data));
      case "status":
        return json_({ ok: true, enrollments: status_(data.email) });
      case "remove":
        return json_(removeEnrollment_(data));
      case "professorList":
        return json_(professorList_(data));
      case "professorSetStatus":
        return json_(professorSetStatus_(data));
      case "professorHistory":
        return json_(professorHistory_(data));
      case "professorNoteList":
        return json_(professorNoteList_(data));
      case "professorAddNote":
        return json_(professorAddNote_(data));
      case "professorRemove":
        return json_(professorRemoveEnrollment_(data));
      case "support":
        return json_(support_(data));
      case "apply":
        return json_(apply_(data));
      case "ping":
        return json_({ ok: true, mensaje: "Conectado con Google." });
      default:
        return json_({ ok: false, error: "Acción desconocida." });
    }
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  const params = (e && e.parameter) || {};
  const action = params.action;

  if (action === "activate" || action === "complete") {
    return manageEnrollment_(params.id, params.token, action);
  }

  if (action === "ping") {
    return ContentService.createTextOutput("Innovate Academy: conectado.");
  }

  return htmlPage_(
    "Enlace inválido",
    "<p>Este enlace no es válido. Revisa el correo original.</p>"
  );
}

/* ------------------------------------------------------------------ */
/* Acciones                                                            */
/* ------------------------------------------------------------------ */

function enroll_(data) {
  const nombre = String(data.nombre || "").trim();
  const email = String(data.email || "").trim().toLowerCase();
  const curso = String(data.curso || "").trim();
  const slug = String(data.slug || "").trim();

  if (!nombre || !email || !curso) {
    return { ok: false, error: "Faltan datos de la inscripción." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "El correo no es válido." };
  }

  const sheet = getSheet_();
  const existente = findEnrollment_(sheet, email, slug);

  if (existente) {
    return { ok: true, enrollment: existente };
  }

  const ahora = new Date().toISOString();
  const id = Utilities.getUuid();

  sheet.appendRow([
    id,
    ahora,
    nombre,
    email,
    curso,
    slug,
    ESTADOS.ESPERA,
    ahora,
  ]);

  const enrollment = {
    id: id,
    fecha: ahora,
    nombre: nombre,
    email: email,
    curso: curso,
    slug: slug,
    estado: ESTADOS.ESPERA,
    actualizado: ahora,
  };

  enviarAvisoInscripcion_(enrollment);

  return { ok: true, enrollment: enrollment };
}

function support_(data) {
  const nombre = String(data.nombre || "").trim();
  const email = String(data.email || "").trim();
  const mensaje = String(data.mensaje || "").trim();

  if (!nombre || !email || !mensaje) {
    return { ok: false, error: "Faltan datos del mensaje." };
  }

  MailApp.sendEmail({
    to: ADMIN_EMAILS.join(","),
    replyTo: email,
    subject: "Soporte — " + nombre,
    htmlBody: template_(
      "Nuevo mensaje de soporte",
      [
        ["Nombre", nombre],
        ["Correo", email],
        ["Fecha", formatearFecha_(new Date())],
      ],
      "<p style=\"white-space:pre-wrap\">" + escapar_(mensaje) + "</p>"
    ),
  });

  return { ok: true };
}

function limitarPostulacion_(valor, maximo) {
  const texto = String(valor == null ? "" : valor)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .replace(/\r\n?/g, "\n")
    .trim();

  return texto.slice(0, maximo);
}

function lineaPostulacion_(valor, maximo) {
  return limitarPostulacion_(valor, maximo)
    .replace(/\s*\n+\s*/g, " ")
    .trim();
}

function apply_(data) {
  const puestosValidos = [
    "Administrador",
    "Marketing",
    "Profesor",
    "Staff",
    "Gestor",
  ];
  const nombre = lineaPostulacion_(data.nombre, 120);
  const email = lineaPostulacion_(data.email, 160).toLowerCase();
  const puesto = lineaPostulacion_(data.puesto, 60);

  if (!nombre || !email || !puesto) {
    return { ok: false, error: "Faltan datos de la postulación." };
  }

  if (puestosValidos.indexOf(puesto) === -1) {
    return { ok: false, error: "El área de postulación no es válida." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "El correo no es válido." };
  }

  const respuestas = Array.isArray(data.respuestas)
    ? data.respuestas
    : [];
  const archivos = Array.isArray(data.archivos) ? data.archivos : [];
  const bloquesRespuestas = [];
  let seccionAbierta = "";

  respuestas.slice(0, 100).forEach(function (item) {
    if (!item || typeof item !== "object") return;

    const seccion = lineaPostulacion_(item.seccion, 200);
    const pregunta = lineaPostulacion_(item.pregunta, 500);
    const respuesta = limitarPostulacion_(item.respuesta, 6000);

    if (!pregunta || !respuesta) return;

    if (seccion && seccion !== seccionAbierta) {
      if (seccionAbierta) bloquesRespuestas.push("</div>");

      bloquesRespuestas.push(
        '<h3 style="margin:20px 0 8px;font-size:14px;color:#111">' +
          escapar_(seccion) +
          "</h3>" +
          '<div style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">'
      );
      seccionAbierta = seccion;
    } else if (!seccionAbierta) {
      bloquesRespuestas.push(
        '<div style="border:1px solid #e5e7eb;border-radius:8px;overflow:hidden">'
      );
      seccionAbierta = "__sin_seccion__";
    }

    bloquesRespuestas.push(
      '<div style="padding:10px 12px;border-top:1px solid #e5e7eb">' +
        '<div style="font-size:12px;color:#6b7280;margin-bottom:4px">' +
        escapar_(pregunta) +
        "</div>" +
        '<div style="font-size:13px;color:#111;white-space:pre-wrap">' +
        escapar_(respuesta) +
        "</div>" +
        "</div>"
    );
  });

  if (seccionAbierta) bloquesRespuestas.push("</div>");

  const enlacesArchivos = [];

  archivos.slice(0, 10).forEach(function (archivo) {
    if (!archivo || typeof archivo !== "object") return;

    const url = lineaPostulacion_(archivo.url, 2000);
    const nombreArchivo =
      lineaPostulacion_(archivo.nombre, 255) || "Archivo";

    if (!/^https:\/\/[^\s"'<>]+$/i.test(url)) return;

    enlacesArchivos.push(
      '<li style="margin:4px 0"><a href="' +
        escapar_(url) +
        '">' +
        escapar_(nombreArchivo) +
        "</a></li>"
    );
  });

  const cuerpo =
    "<p><strong>" +
    escapar_(nombre) +
    "</strong> se postuló a <strong>" +
    escapar_(puesto) +
    "</strong>.</p>" +
    bloquesRespuestas.join("") +
    (enlacesArchivos.length > 0
      ? '<h3 style="margin:20px 0 8px;font-size:14px;color:#111">Archivos adjuntos</h3>' +
        '<ul style="padding-left:18px;margin:0">' +
        enlacesArchivos.join("") +
        "</ul>"
      : "");

  MailApp.sendEmail({
    to: ADMIN_EMAILS.join(","),
    replyTo: email,
    subject: "Postulación: " + puesto + " — " + nombre,
    htmlBody: template_(
      "Nueva postulación",
      [
        ["Nombre", nombre],
        ["Correo", email],
        ["Puesto", puesto],
        ["Fecha", formatearFecha_(new Date())],
      ],
      cuerpo
    ),
  });

  return { ok: true };
}

function status_(email) {
  const buscado = String(email || "").trim().toLowerCase();

  if (!buscado) return [];

  const sheet = getSheet_();
  const values = sheet.getDataRange().getDisplayValues();

  if (values.length < 2) return [];

  const salida = [];

  for (let i = 1; i < values.length; i++) {
    const fila = values[i];

    if (String(fila[3]).trim().toLowerCase() !== buscado) continue;

    salida.push({
      id: fila[0],
      fecha: fila[1],
      nombre: fila[2],
      email: fila[3],
      curso: fila[4],
      slug: fila[5],
      estado: fila[6],
      actualizado: fila[7],
    });
  }

  salida.reverse();

  return salida;
}

function removeEnrollment_(data) {
  const id = String(data.id || "").trim();
  const email = String(data.email || "").trim().toLowerCase();

  if (!id || !email) {
    return { ok: false, error: "Faltan datos para eliminar el curso." };
  }

  const sheet = getSheet_();
  const values = sheet.getDataRange().getDisplayValues();

  for (let i = 1; i < values.length; i++) {
    const fila = values[i];

    if (String(fila[0]).trim() !== id) continue;

    if (String(fila[3]).trim().toLowerCase() !== email) {
      return { ok: false, error: "No puedes eliminar esta inscripción." };
    }

    if (String(fila[6]).trim() !== ESTADOS.COMPLETADO) {
      return {
        ok: false,
        error: "Solo puedes eliminar un curso cuando esté completado.",
      };
    }

    sheet.deleteRow(i + 1);

    return { ok: true };
  }

  return { ok: false, error: "No encontramos esta inscripción." };
}

/* ------------------------------------------------------------------ */
/* Panel del profesor                                                  */
/* ------------------------------------------------------------------ */

function esStaff_(email) {
  const buscado = String(email || "").trim().toLowerCase();

  if (!buscado) return false;

  const esAdmin = ADMIN_EMAILS.some(function (admin) {
    return String(admin).trim().toLowerCase() === buscado;
  });

  if (esAdmin) return true;

  return esProfesorEnSupabase_(buscado);
}

/**
 * Correos registrados en la tabla «profesores» de Supabase, en minúsculas.
 * Se cachean unos segundos para no consultar en cada acción del panel. Si
 * Supabase falla, devuelve una lista vacía y se mantiene el acceso de
 * ADMIN_EMAILS.
 */
function correosProfesoresSupabase_() {
  const cache = CacheService.getScriptCache();
  const enCache = cache.get(PROFESORES_CACHE_KEY);

  if (enCache) {
    try {
      const lista = JSON.parse(enCache);

      if (Array.isArray(lista)) return lista;
    } catch (err) {
      // Caché corrupta: se ignora y se vuelve a consultar.
    }
  }

  try {
    const respuesta = UrlFetchApp.fetch(
      SUPABASE_URL + "/rest/v1/profesores?select=email",
      {
        method: "get",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: "Bearer " + SUPABASE_ANON_KEY,
          Accept: "application/json",
        },
        muteHttpExceptions: true,
      }
    );

    if (respuesta.getResponseCode() !== 200) {
      console.error(
        "Supabase respondió " +
          respuesta.getResponseCode() +
          " al listar profesores."
      );
      return [];
    }

    const filas = JSON.parse(respuesta.getContentText() || "[]");
    const correos = filas
      .map(function (fila) {
        return String((fila && fila.email) || "").trim().toLowerCase();
      })
      .filter(function (correo) {
        return correo.length > 0;
      });

    cache.put(
      PROFESORES_CACHE_KEY,
      JSON.stringify(correos),
      PROFESORES_CACHE_SEGUNDOS
    );

    return correos;
  } catch (err) {
    console.error("No se pudo consultar profesores en Supabase: " + err);
    return [];
  }
}

function esProfesorEnSupabase_(email) {
  return correosProfesoresSupabase_().indexOf(email) !== -1;
}

/**
 * Ejecuta esta función una vez desde el editor de Apps Script para autorizar
 * la conexión externa con Supabase. No modifica nada: solo muestra los correos
 * que el panel reconocerá como profesores.
 */
function verificarProfesores() {
  const correos = correosProfesoresSupabase_();

  console.log("Profesores en Supabase: " + correos.join(", "));

  return correos;
}

function professorList_(data) {
  if (!esStaff_(data.actor)) {
    return { ok: false, error: "No autorizado." };
  }

  const sheet = getSheet_();
  const values = sheet.getDataRange().getDisplayValues();
  const salida = [];

  for (let i = 1; i < values.length; i++) {
    const fila = values[i];

    if (!String(fila[0]).trim()) continue;

    salida.push({
      id: fila[0],
      fecha: fila[1],
      nombre: fila[2],
      email: fila[3],
      curso: fila[4],
      slug: fila[5],
      estado: String(fila[6]).trim(),
      actualizado: fila[7],
    });
  }

  salida.reverse();

  return { ok: true, enrollments: salida, total: salida.length };
}

function professorSetStatus_(data) {
  const actor = String(data.actor || "").trim().toLowerCase();
  const id = String(data.id || "").trim();
  const nuevo = String(data.estado || "").trim();
  const motivo = String(data.motivo || "").trim();

  if (!esStaff_(actor)) {
    return { ok: false, error: "No autorizado." };
  }

  if (!id) {
    return { ok: false, error: "Falta la inscripción." };
  }

  const estadosValidos = [ESTADOS.ESPERA, ESTADOS.CURSANDO, ESTADOS.COMPLETADO];

  if (estadosValidos.indexOf(nuevo) === -1) {
    return { ok: false, error: "Estado no válido." };
  }

  const sheet = getSheet_();
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);
  } catch (err) {
    return {
      ok: false,
      error: "El sistema está ocupado. Inténtalo de nuevo en unos segundos.",
    };
  }

  try {
    const values = sheet.getDataRange().getDisplayValues();

    for (let i = 1; i < values.length; i++) {
      const fila = values[i];

      if (String(fila[0]).trim() !== id) continue;

      const anterior = String(fila[6]).trim();

      if (anterior === nuevo) {
        return { ok: true, sinCambios: true, estado: anterior };
      }

      const avance =
        (anterior === ESTADOS.ESPERA && nuevo === ESTADOS.CURSANDO) ||
        (anterior === ESTADOS.CURSANDO && nuevo === ESTADOS.COMPLETADO);
      const retroceso =
        (anterior === ESTADOS.CURSANDO && nuevo === ESTADOS.ESPERA) ||
        (anterior === ESTADOS.COMPLETADO && nuevo === ESTADOS.CURSANDO);

      if (!avance && !retroceso) {
        return {
          ok: false,
          error:
            "No se puede pasar de «" + anterior + "» a «" + nuevo + "».",
        };
      }

      if (retroceso && motivo.length < 4) {
        return {
          ok: false,
          error:
            "Para retroceder de «" +
            anterior +
            "» a «" +
            nuevo +
            "» escribe el motivo (mínimo 4 caracteres).",
        };
      }

      const ahora = new Date().toISOString();

      sheet.getRange(i + 1, 7).setValue(nuevo);
      sheet.getRange(i + 1, 8).setValue(ahora);

      registrarHistorial_(
        actor,
        id,
        String(fila[2]),
        String(fila[3]),
        String(fila[4]),
        anterior,
        nuevo,
        retroceso ? motivo : ""
      );

      const alumno = String(fila[3]);
      const curso = String(fila[4]);

      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alumno)) {
        try {
          enviarAvisoEstado_(alumno, curso, nuevo, retroceso ? motivo : "");
        } catch (err) {
          console.error("No se pudo avisar al alumno:", err);
        }
      }

      return {
        ok: true,
        estado: nuevo,
        anterior: anterior,
        retroceso: retroceso,
      };
    }
  } finally {
    lock.releaseLock();
  }

  return { ok: false, error: "No encontramos esta inscripción." };
}

function professorRemoveEnrollment_(data) {
  const actor = String(data.actor || "").trim().toLowerCase();
  const id = String(data.id || "").trim();

  if (!esStaff_(actor)) {
    return { ok: false, error: "No autorizado." };
  }

  if (!id) {
    return { ok: false, error: "Falta la inscripción." };
  }

  const sheet = getSheet_();
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);
  } catch (err) {
    return {
      ok: false,
      error: "El sistema está ocupado. Inténtalo de nuevo en unos segundos.",
    };
  }

  try {
    const values = sheet.getDataRange().getDisplayValues();

    for (let i = 1; i < values.length; i++) {
      const fila = values[i];

      if (String(fila[0]).trim() !== id) continue;

      const estado = String(fila[6]).trim();

      if (estado !== ESTADOS.COMPLETADO) {
        return {
          ok: false,
          error:
            "Solo puedes eliminar el curso cuando el alumno lo haya completado.",
        };
      }

      registrarHistorial_(
        actor,
        id,
        String(fila[2]),
        String(fila[3]),
        String(fila[4]),
        estado,
        "Eliminado",
        "Eliminado desde el panel del profesor"
      );

      sheet.deleteRow(i + 1);

      return { ok: true };
    }
  } finally {
    lock.releaseLock();
  }

  return { ok: false, error: "No encontramos esta inscripción." };
}

function professorHistory_(data) {
  if (!esStaff_(data.actor)) {
    return { ok: false, error: "No autorizado." };
  }

  const id = String(data.id || "").trim();
  const limite = Math.max(1, Math.min(100, Number(data.limit) || 50));
  const sheet = getHistorialSheet_(false);

  if (!sheet) {
    return { ok: true, history: [] };
  }

  const values = sheet.getDataRange().getDisplayValues();
  const salida = [];

  for (let i = values.length - 1; i >= 1 && salida.length < limite; i--) {
    const fila = values[i];

    if (id && String(fila[2]).trim() !== id) continue;

    salida.push({
      fecha: fila[0],
      actor: fila[1],
      id: fila[2],
      alumno: fila[3],
      email: fila[4],
      curso: fila[5],
      anterior: fila[6],
      nuevo: fila[7],
      motivo: fila[8] || "",
    });
  }

  return { ok: true, history: salida };
}

function getHistorialSheet_(crear) {
  const ss = getSheet_().getParent();
  let sheet = ss.getSheetByName("Historial");

  if (!sheet && crear) {
    sheet = ss.insertSheet("Historial");
    sheet.appendRow([
      "Fecha",
      "Actor",
      "ID inscripción",
      "Alumno",
      "Correo",
      "Curso",
      "Estado anterior",
      "Estado nuevo",
      "Motivo",
    ]);
    sheet.getRange(1, 1, 1, 9).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange("A:I").setNumberFormat("@");
    sheet.getRange("I:I").setWrap(true);
  }

  return sheet || null;
}

function registrarHistorial_(actor, id, alumno, email, curso, anterior, nuevo, motivo) {
  const sheet = getHistorialSheet_(true);

  sheet.appendRow([
    new Date().toISOString(),
    actor,
    id,
    alumno,
    email,
    curso,
    anterior,
    nuevo,
    motivo || "",
  ]);
}

/* ------------------------------------------------------------------ */
/* Notas internas                                                      */
/* ------------------------------------------------------------------ */

function professorNoteList_(data) {
  if (!esStaff_(data.actor)) {
    return { ok: false, error: "No autorizado." };
  }

  const id = String(data.id || "").trim();
  const sheet = getNotasSheet_(false);

  if (!sheet) {
    return { ok: true, notes: [] };
  }

  const values = sheet.getDataRange().getDisplayValues();
  const salida = [];

  for (let i = values.length - 1; i >= 1; i--) {
    const fila = values[i];

    if (id && String(fila[2]).trim() !== id) continue;

    salida.push({
      fecha: fila[0],
      actor: fila[1],
      id: fila[2],
      alumno: fila[3],
      curso: fila[4],
      nota: fila[5],
    });
  }

  return { ok: true, notes: salida };
}

function professorAddNote_(data) {
  const actor = String(data.actor || "").trim().toLowerCase();
  const id = String(data.id || "").trim();
  const nota = String(data.nota || "").trim();

  if (!esStaff_(actor)) {
    return { ok: false, error: "No autorizado." };
  }

  if (!id) {
    return { ok: false, error: "Falta la inscripción." };
  }

  if (nota.length < 3) {
    return { ok: false, error: "Escribe una nota de al menos 3 caracteres." };
  }

  if (nota.length > 1000) {
    return { ok: false, error: "La nota no puede superar los 1000 caracteres." };
  }

  const sheet = getSheet_();
  const values = sheet.getDataRange().getDisplayValues();
  let alumno = "";
  let curso = "";

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]).trim() !== id) continue;

    alumno = String(values[i][2]);
    curso = String(values[i][4]);
    break;
  }

  if (!alumno) {
    return { ok: false, error: "No encontramos esta inscripción." };
  }

  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(10000);
  } catch (err) {
    return {
      ok: false,
      error: "El sistema está ocupado. Inténtalo de nuevo en unos segundos.",
    };
  }

  try {
    const fecha = new Date().toISOString();

    getNotasSheet_(true).appendRow([fecha, actor, id, alumno, curso, nota]);

    return { ok: true, note: { fecha: fecha, actor: actor, id: id, alumno: alumno, curso: curso, nota: nota } };
  } finally {
    lock.releaseLock();
  }
}

function getNotasSheet_(crear) {
  const ss = getSheet_().getParent();
  let sheet = ss.getSheetByName("Notas");

  if (!sheet && crear) {
    sheet = ss.insertSheet("Notas");
    sheet.appendRow([
      "Fecha",
      "Actor",
      "ID inscripción",
      "Alumno",
      "Curso",
      "Nota",
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight("bold");
    sheet.setFrozenRows(1);
    sheet.getRange("A:F").setNumberFormat("@");
    sheet.getRange("F:F").setWrap(true);
    sheet.setColumnWidth(6, 420);
  }

  return sheet || null;
}

/* ------------------------------------------------------------------ */
/* Activación desde el correo                                          */
/* ------------------------------------------------------------------ */

function manageEnrollment_(id, token, action) {
  const sheet = getSheet_();
  const values = sheet.getDataRange().getValues();

  for (let i = 1; i < values.length; i++) {
    if (String(values[i][0]) !== String(id)) continue;

    if (!tokenValido_(String(id), String(token))) {
      return htmlPage_(
        "Enlace no válido",
        "<p>El enlace de activación no es correcto.</p>"
      );
    }

    const estado =
      action === "complete" ? ESTADOS.COMPLETADO : ESTADOS.CURSANDO;

    sheet.getRange(i + 1, 7).setValue(estado);
    sheet.getRange(i + 1, 8).setValue(new Date().toISOString());

    const alumno = String(values[i][3]);
    const curso = String(values[i][4]);

    if (alumno && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alumno)) {
      enviarAvisoEstado_(alumno, curso, estado);
    }

    return htmlPage_(
      estado === ESTADOS.COMPLETADO ? "Curso completado" : "Curso activado",
      "<p><strong>" +
        escapar_(curso) +
        "</strong> pasó a estado <strong>" +
        estado +
        "</strong>.</p>" +
        "<p>El alumno ya puede ver el cambio en su panel.</p>" +
        '<p><a href="' +
        getSheet_().getParent().getUrl() +
        '">Abrir la hoja de inscripciones</a></p>'
    );
  }

  return htmlPage_(
    "Inscripción no encontrada",
    "<p>No encontramos esta inscripción en la hoja.</p>"
  );
}

function tokenValido_(id, token) {
  const esperado = firma_(id);

  if (esperado.length !== token.length) return false;

  let diferencia = 0;

  for (let i = 0; i < esperado.length; i++) {
    diferencia |= esperado.charCodeAt(i) ^ token.charCodeAt(i);
  }

  return diferencia === 0;
}

function firma_(id) {
  const bytes = Utilities.computeHmacSha256Signature(id, API_KEY);
  return bytes
    .map(function (b) {
      return ("0" + (b & 0xff).toString(16)).slice(-2);
    })
    .join("");
}

/* ------------------------------------------------------------------ */
/* Correos                                                             */
/* ------------------------------------------------------------------ */

function enviarAvisoInscripcion_(enrollment) {
  const url = ScriptApp.getService().getUrl();
  const activar =
    url +
    "?action=activate&id=" +
    encodeURIComponent(enrollment.id) +
    "&token=" +
    firma_(enrollment.id);
  const completar =
    url +
    "?action=complete&id=" +
    encodeURIComponent(enrollment.id) +
    "&token=" +
    firma_(enrollment.id);
  const hoja = getSheet_().getParent().getUrl();

  const botones =
    '<p style="margin:24px 0">' +
    '<a href="' +
    activar +
    '" style="background:#3b82f6;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block;margin-right:8px">Activar curso</a>' +
    '<a href="' +
    completar +
    '" style="background:#e5e7eb;color:#111;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;display:inline-block">Marcar completado</a>' +
    "</p>" +
    '<p style="font-size:12px;color:#6b7280">También puedes editar el estado directamente en la hoja: <a href="' +
    hoja +
    '">abrir hoja</a>.</p>';

  MailApp.sendEmail({
    to: ADMIN_EMAILS.join(","),
    replyTo: enrollment.email,
    subject: "Nueva inscripción: " + enrollment.curso + " — " + enrollment.nombre,
    htmlBody: template_(
      "Nueva inscripción a curso",
      [
        ["Nombre", enrollment.nombre],
        ["Correo", enrollment.email],
        ["Curso", enrollment.curso],
        ["Estado", enrollment.estado],
        ["Fecha", formatearFecha_(new Date(enrollment.fecha))],
      ],
      "<p><strong>" +
        escapar_(enrollment.nombre) +
        "</strong> se inscribió a <strong>" +
        escapar_(enrollment.curso) +
        "</strong>.</p>" +
        botones
    ),
  });
}

function enviarAvisoEstado_(email, curso, estado, motivo) {
  let mensaje;
  let asunto;

  if (estado === ESTADOS.COMPLETADO) {
    mensaje =
      "¡Felicidades! Tu curso <strong>" +
      escapar_(curso) +
      "</strong> quedó marcado como <strong>Completado</strong>.";
    asunto = "Curso completado: " + curso;
  } else if (estado === ESTADOS.ESPERA) {
    mensaje =
      "Tu inscripción a <strong>" +
      escapar_(curso) +
      "</strong> vuelve a estar <strong>En espera</strong>." +
      (motivo ? " Motivo: " + escapar_(motivo) + "." : "") +
      " Si crees que es un error, responde a este correo.";
    asunto = "Actualización de tu inscripción: " + curso;
  } else {
    mensaje =
      "Tu inscripción a <strong>" +
      escapar_(curso) +
      "</strong> ya está <strong>activa</strong>. ¡Puedes empezar cuando quieras!";
    asunto = "Tu curso está activo: " + curso;
  }

  MailApp.sendEmail({
    to: email,
    subject: asunto,
    htmlBody: template_(
      "Innovate Academy",
      [["Curso", curso], ["Estado", estado]],
      "<p>" + mensaje + "</p>"
    ),
  });
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function getSheet_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty(SHEET_PROP);

  if (!id) {
    throw new Error("Falta ejecutar setup() una vez en Apps Script.");
  }

  const ss = SpreadsheetApp.openById(id);
  let sheet = ss.getSheetByName(TAB_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(TAB_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange("A:H").setNumberFormat("@");
  }

  return sheet;
}

function findEnrollment_(sheet, email, slug) {
  const values = sheet.getDataRange().getDisplayValues();

  for (let i = 1; i < values.length; i++) {
    const fila = values[i];
    const mismoEmail =
      String(fila[3]).trim().toLowerCase() === String(email).toLowerCase();
    const mismoSlug = String(fila[5]).trim() === String(slug).trim();

    if (mismoEmail && mismoSlug) {
      return {
        id: fila[0],
        fecha: fila[1],
        nombre: fila[2],
        email: fila[3],
        curso: fila[4],
        slug: fila[5],
        estado: fila[6],
        actualizado: fila[7],
      };
    }
  }

  return null;
}

function template_(titulo, filas, cuerpoHtml) {
  const filasHtml = filas
    .map(function (fila) {
      return (
        '<tr><td style="padding:6px 12px 6px 0;color:#6b7280;font-size:13px">' +
        escapar_(fila[0]) +
        '</td><td style="padding:6px 0;font-size:13px"><strong>' +
        escapar_(fila[1]) +
        "</strong></td></tr>"
      );
    })
    .join("");

  return (
    '<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;color:#111">' +
    '<h2 style="margin:0 0 16px">' +
    escapar_(titulo) +
    "</h2>" +
    '<table style="border-collapse:collapse;margin-bottom:16px">' +
    filasHtml +
    "</table>" +
    cuerpoHtml +
    '<p style="margin-top:28px;font-size:11px;color:#9ca3af">Innovate Academy · Enviado desde Gmail</p>' +
    "</div>"
  );
}

function htmlPage_(titulo, contenido) {
  return HtmlService.createHtmlOutput(
    '<!doctype html><html lang="es"><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1">' +
      "<title>" +
      escapar_(titulo) +
      "</title></head>" +
      '<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#fbfbf8;font-family:Arial,Helvetica,sans-serif;color:#111;padding:24px">' +
      '<div style="max-width:480px;background:#fff;border:1px solid #ecece6;border-radius:16px;padding:32px;text-align:center">' +
      '<div style="width:52px;height:52px;border-radius:50%;background:#dcfce7;color:#16a34a;display:flex;align-items:center;justify-content:center;margin:0 auto 16px;font-size:26px">✓</div>' +
      "<h1 style=\"font-size:22px;margin:0 0 12px\">" +
      escapar_(titulo) +
      "</h1>" +
      '<div style="font-size:14px;line-height:1.6;color:#555">' +
      contenido +
      "</div>" +
      '<p style="margin-top:24px"><a href="https://innovateweb.vercel.app/mis-cursos" style="color:#3b82f6;font-weight:600">Ir a Innovate Academy</a></p>' +
      "</div></body></html>"
  );
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function escapar_(valor) {
  return String(valor)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatearFecha_(fecha) {
  return Utilities.formatDate(
    fecha,
    Session.getScriptTimeZone(),
    "dd/MM/yyyy HH:mm"
  );
}

/**
 * Envía un correo de prueba a los admins.
 * Ejecútala manualmente para comprobar Gmail.
 */
function enviarPrueba() {
  MailApp.sendEmail({
    to: ADMIN_EMAILS.join(","),
    subject: "Innovate Academy — Prueba de Gmail",
    htmlBody: "<p>Si ves este correo, Gmail ya está conectado con la academia.</p>",
  });
}
