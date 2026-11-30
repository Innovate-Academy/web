"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ProfileForm({
  perfil,
  puedeGuardar,
}: {
  perfil: { id: string; nombre: string; email: string; bio: string; foto: string };
  puedeGuardar: boolean;
}) {
  const router = useRouter();
  const [nombre, setNombre] = useState(perfil.nombre);
  const [email, setEmail] = useState(perfil.email);
  const [bio, setBio] = useState(perfil.bio);
  const [foto, setFoto] = useState(perfil.foto);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);

  const correoCambiado =
    email.trim().toLowerCase() !== perfil.email.trim().toLowerCase();

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setGuardando(true);
    setError(null);
    setGuardado(false);

    try {
      const response = await fetch("/api/profesor/perfil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: perfil.id, nombre, email, bio, foto }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "No se pudo guardar el perfil.");
        return;
      }

      setGuardado(true);
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <form
      onSubmit={enviar}
      className="rounded-xl border border-border bg-white p-5"
    >
      {!puedeGuardar && (
        <div className="mb-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
          La edición está desactivada: falta{" "}
          <code className="rounded bg-white px-1 py-0.5 text-[11px]">
            SUPABASE_SERVICE_ROLE_KEY
          </code>{" "}
          en el servidor. Puedes ver los datos, pero no guardar cambios.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Nombre
          </span>
          <input
            type="text"
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            required
            minLength={2}
            maxLength={80}
            disabled={!puedeGuardar}
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand disabled:bg-panel/60 sm:text-sm"
          />
        </label>

        <label className="block">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Correo de Google
          </span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            disabled={!puedeGuardar}
            className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand disabled:bg-panel/60 sm:text-sm"
          />
          <span className="mt-1 block text-[11px] leading-relaxed text-muted">
            Es el correo con el que entras al panel. Si lo cambias, la próxima
            vez tendrás que iniciar sesión con el nuevo.
          </span>
        </label>
      </div>

      <label className="mt-4 block">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Foto (URL)
        </span>
        <input
          type="url"
          value={foto}
          onChange={(event) => setFoto(event.target.value)}
          placeholder="https://…"
          disabled={!puedeGuardar}
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand disabled:bg-panel/60 sm:text-sm"
        />
      </label>

      <label className="mt-4 block">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Biografía
        </span>
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={4}
          maxLength={500}
          placeholder="Cuéntale a los alumnos qué enseñas y tu experiencia."
          disabled={!puedeGuardar}
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand disabled:bg-panel/60 sm:text-sm"
        />
        <span className="mt-1 block text-[11px] text-muted">
          {bio.length}/500
        </span>
      </label>

      {correoCambiado && puedeGuardar && (
        <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] leading-relaxed text-amber-900">
          Vas a cambiar tu correo de acceso. Después de guardar, este panel
          dejará de reconocerte hasta que vuelvas a iniciar sesión con el correo
          nuevo.
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}

      {guardado && (
        <p
          role="status"
          className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-800"
        >
          Perfil guardado.
        </p>
      )}

      <div className="mt-5 flex justify-end">
        <button
          type="submit"
          disabled={guardando || !puedeGuardar}
          className="rounded-lg bg-brand px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
        >
          {guardando ? "Guardando…" : "Guardar cambios"}
        </button>
      </div>
    </form>
  );
}
