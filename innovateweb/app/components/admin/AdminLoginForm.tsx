"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function AdminLoginForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  async function entrar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setEntrando(true);
    setError(null);

    try {
      const respuesta = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const datos = (await respuesta.json().catch(() => ({}))) as {
        error?: string;
      };

      if (!respuesta.ok) {
        setError(datos.error ?? "No se pudo iniciar sesión.");
        setPassword("");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
    } finally {
      setEntrando(false);
    }
  }

  return (
    <form
      onSubmit={entrar}
      className="rounded-xl border border-border bg-white p-6 shadow-sm"
    >
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-wide text-muted">
          Contraseña del back office
        </span>
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          autoFocus
          required
          className="mt-1.5 w-full rounded-lg border border-gray-300 px-3 py-2.5 text-base outline-none transition-all focus:border-brand focus:ring-2 focus:ring-brand sm:text-sm"
        />
      </label>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm leading-relaxed text-red-700"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={entrando || password.length === 0}
        className="mt-5 w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover disabled:opacity-60"
      >
        {entrando ? "Comprobando…" : "Entrar"}
      </button>
    </form>
  );
}
