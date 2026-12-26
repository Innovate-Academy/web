import type { Metadata } from "next";
import {
  LegalLayout,
  LegalList,
  LegalNote,
  LegalSection,
  LegalTable,
} from "../components/LegalLayout";

export const metadata: Metadata = {
  title: "Política de cookies | Innovate Academy",
  description:
    "Cookies técnicas y de analítica que utiliza Innovate Academy y cómo puedes gestionarlas.",
};

export default function Cookies() {
  return (
    <LegalLayout
      title="Política de cookies"
      current="/cookies"
      intro="Esta Web utiliza cookies técnicas necesarias para funcionar y cookies de analítica de Google Analytics 4 para medir las visitas. No usamos cookies publicitarias ni píxeles de redes sociales."
    >
      <LegalSection title="1. Qué son las cookies">
        <p>
          Las cookies son pequeños archivos que se guardan en tu dispositivo al
          visitar una web. También puede utilizarse almacenamiento local del
          navegador con finalidades técnicas similares. Algunas cookies son
          necesarias para que la web funcione; otras, como las de analítica o
          publicidad, permiten medir el uso del sitio o mostrar anuncios.
        </p>
      </LegalSection>

      <LegalSection title="2. Cookies que utilizamos">
        <p>
          En la fecha de esta política, la Web utiliza los siguientes elementos:
        </p>
        <LegalTable
          columns={["Nombre", "Titularidad", "Finalidad", "Duración"]}
          rows={[
            [
              <code key="session" className="font-mono text-[11px] text-foreground">
                session
              </code>,
              "Propia",
              "Mantener tu sesión iniciada después de acceder con Google. Es una cookie técnica, httpOnly y SameSite=Lax.",
              "30 días",
            ],
            [
              "Cookies de Google",
              "Terceros (Google)",
              "Se generan en el dominio de Google durante el proceso de inicio de sesión con Google. Son necesarias para completar el acceso y se rigen por la política de Google.",
              "Según Google",
            ],
            [
              <>
                <code key="_ga" className="font-mono text-[11px] text-foreground">
                  _ga
                </code>
                {" y "}
                <code key="_ga_9RSQ0L39J7" className="font-mono text-[11px] text-foreground">
                  _ga_9RSQ0L39J7
                </code>
              </>,
              "Terceros (Google Analytics 4 mediante Google Tag Manager)",
              "Medir el número de visitas y el uso agregado de la web (páginas vistas, dispositivo y origen aproximado de la visita).",
              "Hasta 14 meses",
            ],
          ]}
        />
        <p>
          La cookie de sesión y las cookies del inicio de sesión con Google son
          estrictamente necesarias para prestar el servicio que solicitas y no
          requieren consentimiento conforme al artículo 22.2 de la LSSI-CE. Las
          cookies de analítica se cargan al iniciar la página mediante Google
          Tag Manager (ID G-9RSQ0L39J7).
        </p>
        <LegalNote>
          No utilizamos cookies publicitarias ni píxeles de redes sociales.
          Puedes bloquear o eliminar las cookies de analítica desde tu navegador
          sin perder el acceso al panel. Si en el futuro incorporamos cookies
          publicitarias, actualizaremos esta página y pediremos tu consentimiento
          antes de instalarlas.
        </LegalNote>
      </LegalSection>

      <LegalSection title="3. Cómo gestionar las cookies">
        <p>
          Puedes bloquear o borrar las cookies desde la configuración de tu
          navegador. Si bloqueas la cookie de sesión, algunas funciones dejarán
          de funcionar, como mantener la sesión iniciada o acceder a tu panel de
          cursos.
        </p>
        <LegalList
          items={[
            <>
              <strong className="text-foreground">Chrome:</strong> Configuración
              → Privacidad y seguridad → Cookies y otros datos de sitios.
            </>,
            <>
              <strong className="text-foreground">Firefox:</strong> Ajustes →
              Privacidad y seguridad → Cookies y datos del sitio.
            </>,
            <>
              <strong className="text-foreground">Safari:</strong> Preferencias →
              Privacidad → Gestionar datos de sitios web.
            </>,
            <>
              <strong className="text-foreground">Edge:</strong> Configuración →
              Cookies y permisos del sitio → Cookies y datos almacenados.
            </>,
          ]}
        />
        <p>
          También puedes cerrar sesión desde la Web para eliminar la cookie de
          sesión y volver a iniciarla cuando quieras. Para impedir la medición
          con Google Analytics, puedes instalar el complemento de exclusión de
          Google Analytics o bloquear las cookies de analítica en tu navegador.
        </p>
      </LegalSection>

      <LegalSection title="4. Cambios en esta política">
        <p>
          Si cambiamos las cookies que utilizamos, publicaremos la nueva versión
          con su fecha. La versión vigente es la que aparece publicada en esta
          página.
        </p>
      </LegalSection>
    </LegalLayout>
  );
}
