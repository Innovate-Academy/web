import Link from "next/link";
import { getSession } from "@/app/lib/session";
import {
  mensajeError,
  perfilDelProfesor,
  perfilEditableConfigurado,
} from "@/app/lib/professor-data";
import ProfileForm from "@/app/components/profesor/ProfileForm";
import type { Profesor } from "@/app/lib/professor";

export const dynamic = "force-dynamic";

export default async function PerfilPage() {
  const user = await getSession();

  if (!user) return null;

  let perfil: Profesor | null = null;
  let error: string | null = null;

  try {
    perfil = await perfilDelProfesor(user.email);
  } catch (err) {
    error = mensajeError(err);
  }

  const puedeGuardar = perfilEditableConfigurado();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold tracking-tight sm:text-2xl">
          Mi perfil
        </h2>
        <p className="mt-1 text-sm text-muted">
          Estos datos se guardan en la tabla «profesores» de Supabase y son los
          que ven los alumnos en la página de cada curso.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900"
        >
          <strong className="font-semibold">
            No se pudo cargar tu perfil.
          </strong>{" "}
          {error}
        </div>
      )}

      {!error && !perfil && (
        <div className="rounded-xl border border-border bg-white p-6">
          <p className="text-sm font-semibold text-foreground">
            Tu cuenta no está vinculada a un registro de profesor.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Iniciaste sesión con <strong>{user.email}</strong>, pero ese correo
            no aparece en la tabla «profesores» de Supabase. Para editar tu
            ficha, añade una fila con tu nombre y ese mismo correo.
          </p>
          <Link
            href="/dashboard/profesor/profesores"
            className="mt-4 inline-block rounded-lg border border-border bg-white px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-panel"
          >
            Ver profesores registrados
          </Link>
        </div>
      )}

      {perfil && (
        <>
          <ProfileForm
            perfil={{
              id: perfil.id,
              nombre: perfil.nombre ?? "",
              email: perfil.email ?? user.email,
              bio: perfil.bio ?? perfil.descripcion ?? "",
              foto: perfil.foto ?? perfil.avatar_url ?? "",
            }}
            puedeGuardar={puedeGuardar}
          />

          <p className="text-[11px] leading-relaxed text-muted">
            La foto debe ser un enlace público (por ejemplo, la URL de una
            imagen de Discord o de tu web). Si la dejas vacía, se mostrarán tus
            iniciales.
          </p>
        </>
      )}
    </div>
  );
}
