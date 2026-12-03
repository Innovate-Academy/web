import { createHash } from "crypto";

// Datos del titular que aparecen en las páginas legales.
// Completa los campos vacíos o configúralos en variables de entorno cuando estén disponibles:
// son obligatorios para el aviso legal (art. 10 LSSI) y para las hojas de reclamaciones.
export const LEGAL_INFO = {
  nombreComercial: "Innovate Academy",
  titular: process.env.NEXT_PUBLIC_LEGAL_TITULAR ?? "",
  nif: process.env.NEXT_PUBLIC_LEGAL_NIF ?? "",
  domicilio: process.env.NEXT_PUBLIC_LEGAL_DOMICILIO ?? "",
  comunidad: process.env.NEXT_PUBLIC_LEGAL_COMUNIDAD ?? "",
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "soporte@innovateacademy.site",
  emailAdmin: process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "administracion@innovateacademy.site",
  emailPrivacidad: process.env.NEXT_PUBLIC_PRIVACY_EMAIL ?? "soporte@innovateacademy.site",
  web: process.env.NEXT_PUBLIC_APP_URL ?? "https://innovateacademy.site",
  fecha: "26 de noviembre de 2026",
  version: "2.0",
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
