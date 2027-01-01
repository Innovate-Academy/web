import type { Metadata } from "next";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Chatbot from "./components/Chatbot";
import DecoracionNavidad from "./components/navidad/DecoracionNavidad";
import Script from "next/script";
import "./globals.css";

const SITE_TITLE = "Innovate Academy | Academia de programación en directo";
const SITE_DESCRIPTION =
  "Nueve cursos de programación y tres packs en directo por Google Meet. Grupos reducidos, proyecto final y matrícula directa online.";
const BRAND_VERSION = "4";
const OG_IMAGE = `/brand/innovate-og-image.png?v=${BRAND_VERSION}`;

export const metadata: Metadata = {
  title: {
    default: SITE_TITLE,
    template: "%s | Innovate Academy",
  },
  description: SITE_DESCRIPTION,
  applicationName: "Innovate Academy",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://www.innovateacademy.digital"
  ),
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      {
        url: `/brand/favicon-innovate-96.png?v=${BRAND_VERSION}`,
        sizes: "96x96",
        type: "image/png",
      },
      {
        url: `/brand/favicon-innovate-192.png?v=${BRAND_VERSION}`,
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: `/brand/favicon-innovate-512.png?v=${BRAND_VERSION}`,
        sizes: "512x512",
        type: "image/png",
      },
      {
        url: `/brand/favicon-innovate-32.png?v=${BRAND_VERSION}`,
        sizes: "32x32",
        type: "image/png",
      },
      {
        url: `/brand/favicon-innovate.ico?v=${BRAND_VERSION}`,
        sizes: "any",
        type: "image/x-icon",
      },
    ],
    shortcut: `/brand/favicon-innovate.ico?v=${BRAND_VERSION}`,
    apple: [
      {
        url: `/brand/favicon-innovate-apple-180.png?v=${BRAND_VERSION}`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: "Innovate Academy",
    locale: "es_ES",
    type: "website",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "Innovate Academy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col bg-background text-foreground">
        <Script id="theme-init" strategy="beforeInteractive">
          {`
            try {
              if (localStorage.getItem("innovate-academy-theme") === "light") {
                document.documentElement.dataset.theme = "light";
              } else {
                document.documentElement.dataset.theme = "dark";
              }
            } catch {
              document.documentElement.dataset.theme = "dark";
            }
          `}
        </Script>
        <Script
          id="gtm-external"
          src="https://www.googletagmanager.com/gtm.js?id=G-9RSQ0L39J7"
          strategy="beforeInteractive"
        />
        <Script id="gtm-inline" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
          `}
        </Script>
        <Navbar />
        <div
          role="note"
          className="w-full border-b border-amber-200 bg-amber-100 px-4 py-2.5 text-center text-xs font-semibold text-amber-900 sm:text-sm"
        >
          Esta página está en desarrollo — Los contenidos y funcionalidades
          pueden cambiar.
        </div>
        <div className="flex-1">{children}</div>
        <Footer />
        <Chatbot />
        <DecoracionNavidad />
      </body>
    </html>
  );
}
