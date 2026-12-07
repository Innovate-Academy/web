import { createHash } from "crypto";
import legalInfo from "./legal-info.json";

// Datos del titular que aparecen en las páginas legales.
// Los valores por defecto viven en `legal-info.json` para que el generador del
// chatbot use exactamente los mismos datos. Completa los campos vacíos con
// variables de entorno: son obligatorios para el aviso legal (art. 10 LSSI) y
// para las hojas de reclamaciones.
function valorEntorno(valor: string | undefined, defecto: string): string {
  const limpio = valor?.trim();
  return limpio ? limpio : defecto;
}

export const LEGAL_INFO = {
  nombreComercial: legalInfo.nombreComercial,
  titular: valorEntorno(process.env.NEXT_PUBLIC_LEGAL_TITULAR, legalInfo.titular),
  nif: valorEntorno(process.env.NEXT_PUBLIC_LEGAL_NIF, legalInfo.nif),
  domicilio: valorEntorno(
    process.env.NEXT_PUBLIC_LEGAL_DOMICILIO,
    legalInfo.domicilio
  ),
  comunidad: valorEntorno(
    process.env.NEXT_PUBLIC_LEGAL_COMUNIDAD,
    legalInfo.comunidad
  ),
  email: valorEntorno(process.env.NEXT_PUBLIC_SUPPORT_EMAIL, legalInfo.email),
  emailAdmin: valorEntorno(
    process.env.NEXT_PUBLIC_ADMIN_EMAIL,
    legalInfo.emailAdmin
  ),
  emailPrivacidad: valorEntorno(
    process.env.NEXT_PUBLIC_PRIVACY_EMAIL,
    legalInfo.emailPrivacidad
  ),
  web: valorEntorno(process.env.NEXT_PUBLIC_APP_URL, legalInfo.web),
  fecha: legalInfo.fecha,
  version: legalInfo.version,
} as const;

export const titularLegal = LEGAL_INFO.titular || LEGAL_INFO.nombreComercial;

export interface LegalDocumentMeta {
  slug: string;
  title: string;
  version: string;
  publishedAt: string;
  hash: string;
}

function hashVersion(slug: string, version: string): string {
  return createHash("sha256")
    .update(`${slug}:${version}:${LEGAL_INFO.fecha}`)
    .digest("hex")
    .slice(0, 16);
}

export const LEGAL_DOCUMENTS: LegalDocumentMeta[] = [
  {
    slug: "aviso-legal",
    title: "Aviso legal",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("aviso-legal", "2.0"),
  },
  {
    slug: "terminos-servicios",
    title: "Condiciones generales de contratación y uso",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("terminos-servicios", "2.0"),
  },
  {
    slug: "privacidad",
    title: "Política de privacidad",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("privacidad", "2.0"),
  },
  {
    slug: "cookies",
    title: "Política de cookies",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("cookies", "2.0"),
  },
  {
    slug: "desistimiento",
    title: "Política de desistimiento y reembolso",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("desistimiento", "2.0"),
  },
  {
    slug: "familias",
    title: "Información para familias y menores",
    version: "2.0",
    publishedAt: "2026-11-26T00:00:00.000Z",
    hash: hashVersion("familias", "2.0"),
  },
];

export function getLegalDocMeta(slug: string): LegalDocumentMeta | undefined {
  return LEGAL_DOCUMENTS.find((doc) => doc.slug === slug);
}
