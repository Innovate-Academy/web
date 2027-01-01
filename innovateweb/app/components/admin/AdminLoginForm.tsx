"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_ID_CONFIGURADO,
} from "@/app/lib/google-auth-config";

interface CredentialResponse {
  credential?: string;
}

interface GoogleIdentity {
  initialize(options: {
    client_id: string;
    callback: (response: CredentialResponse) => void;
  }): void;
  renderButton(
    parent: HTMLElement,
    options: Record<string, string | number | boolean>
  ): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdentity } };
  }
}

export default function AdminLoginForm() {
  const [scriptReady, setScriptReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const buttonRef = useRef<HTMLDivElement>(null);

  const handleCredential = useCallback(async (response: CredentialResponse) => {
    if (!response.credential) return;
    setVerifying(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: response.credential }),
      });
      const datos = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(datos.error ?? "No se pudo iniciar sesión.");
        setVerifying(false);
        return;
      }
      window.location.href = "/panel-gestion-9x7";
    } catch {
      setError("No se pudo conectar. Inténtalo de nuevo.");
      setVerifying(false);
    }
  }, []);

  useEffect(() => {
    if (!scriptReady || !GOOGLE_CLIENT_ID_CONFIGURADO || !buttonRef.current || !window.google) return;
    window.google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: handleCredential,
    });
    window.google.accounts.id.renderButton(buttonRef.current, {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "signin_with",
      logo_alignment: "left",
      width: 320,
    });
  }, [scriptReady, handleCredential]);

  return (
    <div className="rounded-xl border border-border bg-white p-6 shadow-sm">
      {GOOGLE_CLIENT_ID_CONFIGURADO ? (
        <>
          <Script
            src="https://accounts.google.com/gsi/client"
            strategy="afterInteractive"
            onLoad={() => setScriptReady(true)}
          />
          <div className="flex min-h-[44px] items-center justify-center">
            <div ref={buttonRef} />
          </div>
          {verifying && (
            <p className="mt-4 text-center text-xs text-muted">Verificando…</p>
          )}
        </>
      ) : (
        <p className="text-sm text-red-700">Google no configurado.</p>
      )}
      {error && (
        <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}