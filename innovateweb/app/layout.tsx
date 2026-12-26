import type { Metadata } from "next";
import Footer from "./components/Footer";
import Navbar from "./components/Navbar";
import Chatbot from "./components/Chatbot";
import DecoracionNavidad from "./components/navidad/DecoracionNavidad";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Innovate Academy | Academia de programación en directo",
    template: "%s | Innovate Academy",
  },
  description:
    "Nueve cursos de programación y tres packs en directo por Google Meet. Grupos reducidos, proyecto final y matrícula directa online.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL ?? "https://innovateacademy.digital"
  ),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="flex min-h-screen flex-col bg-background text-foreground">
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
        <div className="flex-1">{children}</div>
        <Footer />
        <Chatbot />
        <DecoracionNavidad />
      </body>
    </html>
  );
}
