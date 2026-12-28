"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import LogoSanta from "./navidad/LogoSanta";

const LockIcon = ({
  className = "ml-1 h-4 w-4 text-muted",
}: {
  className?: string;
}) => (
  <svg
    className={className}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
    />
  </svg>
);

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "/cursos", label: "Cursos" },
  { href: "/dashboard", label: "Mi panel", requiresAuth: true },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
  { href: "/soporte", label: "Soporte" },
  { href: "/postula", label: "Postulaciones" },
];

interface GoogleUser {
  id: string;
  email: string;
  name: string;
  picture: string | null;
}

export default function Navbar() {
  const pathname = usePathname();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSession() {
      try {
        const res = await fetch("/api/auth/session", {
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
        });
        const data = await res.json();
        setUser(data.user ?? null);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    fetchSession();
  }, []);

  const isActive = (href: string) =>
    href === "/"
      ? pathname === "/"
      : pathname === href || pathname?.startsWith(`${href}/`);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/");
  };

  return (
    <header className="relative border-b border-border bg-background">
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-[linear-gradient(90deg,#c72c3c_0_25%,#f6e7c9_25%_50%,#17836f_50%_75%,#e8a63a_75%_100%)] bg-[length:112px_3px]"
      />
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <Link href="/" className="flex min-w-0 items-center gap-2.5">
          <LogoSanta size={40} priority />
          <span className="truncate text-base font-semibold tracking-tight sm:text-lg">
            Innovate Academy
          </span>
        </Link>

        <ul className="hidden items-center gap-6 text-sm md:flex">
          {LINKS.map((link) => (
            <li key={link.href}>
              {link.requiresAuth && !user && !loading ? (
                <span className="flex cursor-not-allowed items-center gap-1 text-muted hover:text-foreground">
                  <Link
                    href="/login"
                    className="text-muted hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                  <LockIcon />
                </span>
              ) : (
                <Link
                  href={link.href}
                  className={
                    isActive(link.href)
                      ? "font-semibold text-brand"
                      : "text-muted hover:text-foreground"
                  }
                >
                  {link.label}
                </Link>
              )}
            </li>
          ))}
        </ul>

        <Link
          href="/comunidad"
          className={`hidden text-sm hover:text-foreground md:block ${
            isActive("/comunidad") ? "font-semibold text-brand" : "text-muted"
          }`}
        >
          Comunidad
        </Link>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {loading ? (
            <div className="hidden h-2 w-2 animate-pulse rounded-full bg-brand md:block" />
          ) : user ? (
            <div className="relative">
              <button
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                aria-label={`Cuenta de ${user.name}`}
                className="flex items-center gap-2 rounded-full border border-border bg-white px-1.5 py-1.5 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-panel sm:px-3"
              >
                {user.picture ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.picture}
                    alt=""
                    className="h-7 w-7 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="ml-1 hidden max-w-[120px] truncate sm:inline">
                  {user.name}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 z-50 mt-2 w-48 rounded-xl border border-border bg-white p-2 shadow-lg">
                  <Link
                    href="/dashboard"
                    onClick={() => setUserMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-panel"
                  >
                    Mi panel
                  </Link>
                  <Link
                    href="/perfil"
                    onClick={() => setUserMenuOpen(false)}
                    className="block rounded-lg px-3 py-2 text-sm text-gray-700 hover:bg-panel"
                  >
                    Ver perfil
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="block w-full rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="hidden whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover md:inline-flex"
            >
              Iniciar sesión
            </Link>
          )}
        </div>
      </nav>

      <div className="border-t border-border/70 bg-white/85 md:hidden">
        <nav
          aria-label="Navegación móvil"
          className="mx-auto max-w-6xl px-3 py-2 sm:px-6"
        >
          <ul className="flex flex-wrap items-center gap-1 text-xs font-medium sm:gap-1.5">
            {LINKS.map((link) => {
              const active = isActive(link.href);

              return (
                <li key={link.href}>
                  {link.requiresAuth && !user && !loading ? (
                    <Link
                      href="/login"
                      className="inline-flex items-center whitespace-nowrap rounded-full px-2 py-1.5 text-muted transition-colors hover:bg-panel hover:text-foreground sm:px-2.5"
                    >
                      {link.label}
                      <LockIcon className="ml-1 h-3.5 w-3.5 text-muted/80" />
                    </Link>
                  ) : (
                    <Link
                      href={link.href}
                      className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-1.5 transition-colors sm:px-2.5 ${
                        active
                          ? "bg-brand/10 font-semibold text-brand"
                          : "text-muted hover:bg-panel hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              );
            })}
            <li>
              <Link
                href="/comunidad"
                className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-1.5 transition-colors sm:px-2.5 ${
                  isActive("/comunidad")
                    ? "bg-brand/10 font-semibold text-brand"
                    : "text-muted hover:bg-panel hover:text-foreground"
                }`}
              >
                Comunidad
              </Link>
            </li>
            {!loading && !user ? (
              <li>
                <Link
                  href="/login"
                  className="inline-flex items-center whitespace-nowrap rounded-full bg-brand px-3 py-1.5 font-semibold text-white shadow-[0_8px_20px_-10px_rgba(59,130,246,0.9)] transition-colors hover:bg-brand-hover sm:px-3.5"
                >
                  Iniciar sesión
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
      </div>
    </header>
  );
}
