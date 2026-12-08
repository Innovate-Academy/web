# Innovate Academy — Web

Sitio web construido con **Next.js 16**, **React 19**, **TypeScript** y **Tailwind CSS 4**. El catálogo de cursos se lee desde Supabase.

## Estructura

```text
innovateweb/
├── app/
│   ├── components/     # Navbar, Footer y componentes compartidos
│   ├── cursos/         # Página de cursos
│   ├── utils/supabase/ # Clientes de Supabase
│   ├── globals.css     # Tokens de color y estilos base
│   └── layout.tsx      # Navegación y pie compartidos
├── public/
└── next.config.ts
```

## Desarrollo local

```bash
pnpm install
pnpm dev
```

Abre `http://localhost:3000`.

## Chatbot

El asistente usa una base de conocimiento JSON y un matcher determinista, sin IA. Antes de `dev`, `build` y `lint` se regeneran los datos de cursos y legal:

- `app/lib/chatbot/sources/cursos-estaticos.json`: preguntas fijas de cursos y plan de pago de HTML / CSS.
- `app/lib/chatbot/sources/legal.json`: preguntas de las páginas legales.
- `app/lib/legal-info.json`: datos legales compartidos con las páginas de aviso legal, privacidad y reclamaciones.
- `app/lib/chatbot/data/cursos.json` y `legal.json`: archivos generados, no versionados.

Comandos útiles:

```bash
pnpm chatbot:build   # regenera desde Supabase y legal-info.json
pnpm chatbot:check   # comprueba que los JSON generados están al día
```

El build falla si Supabase no responde, si falta un curso o si el plan de pago de HTML / CSS no coincide con el precio de la base de datos.

### Soporte en vivo

Cuando alguien pide hablar con una persona, el asistente muestra **Abrir chat en vivo**. El visitante deja su nombre, correo y consulta; la web avisa por Gmail a los administradores y guarda la conversación en Google Sheets. El equipo responde desde **Panel de profesor → Soporte**, y el visitante ve las respuestas en el mismo chat (actualización cada pocos segundos).

Las acciones nuevas de Apps Script (`chatCreate`, `chatVisitorGet`, `chatVisitorSend`, `chatStaffList`, `chatStaffGet`, `chatStaffSend`, `chatStaffClose`) crean automáticamente las pestañas **Soporte chats** y **Soporte mensajes**. Hay que publicar una nueva versión del despliegue para que funcionen.

## Despliegue en Vercel

- Root Directory: `innovateweb`
- Framework Preset: Next.js
- Sin `output: export`: el proyecto usa renderizado de Next.js en Vercel.

## Estado actual

La página `/cursos` sigue la maqueta de Figma: hero, selector de moneda de referencia, 9 cursos, packs y acceso a soporte. Los botones de inscripción son visualmente activos pero todavía no ejecutan ninguna acción ni conceden acceso.

Los precios y la moneda de cobro siguen pendientes de confirmación.
