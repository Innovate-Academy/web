"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import LogoSanta from "./navidad/LogoSanta";

const LockIcon = () => (
  <svg
    className="ml-1 h-4 w-4 text-muted"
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [user, setUser] = useState<GoogleUser | null>(null);
  const [loading, setLoading] = useState(true);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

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

  useEffect(() => {
    if (!menuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const handleResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.replace("/");
  };

  return (
    <>
      <header className="relative z-40 border-b border-border bg-background">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-[linear-gradient(90deg,#c72c3c_0_25%,#f6e7c9_25%_50%,#17836f_50%_75%,#e8a63a_75%_100%)] bg-[length:112px_3px]"
        />
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <LogoSanta size={40} priority />
            <span className="hidden text-lg font-semibold tracking-tight sm:inline">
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
                      pathname === link.href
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
            className="hidden text-sm text-muted hover:text-foreground md:block"
          >
            Comunidad
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {loading ? (
              <div className="hidden h-2 w-2 animate-pulse rounded-full bg-brand md:block" />
            ) : user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((v) => !v)}
                  className="flex items-center gap-2 rounded-full bg-gray-100 px-2 py-1.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-200 sm:px-3"
                >
                  {user.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.picture}
                      alt={user.name}
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-600">
                      {user.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <span className="ml-1 hidden max-w-[120px] truncate sm:inline">
                    {user.name}
                  </span>
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-48 rounded-lg border border-border bg-white p-2 shadow-lg">
                    <a
                      href="/dashboard"
                      onClick={() => setUserMenuOpen(false)}
                      className="block rounded px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Mi panel
                    </a>
                    <a
                      href="/perfil"
                      onClick={() => setUserMenuOpen(false)}
                      className="block rounded px-3 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      Ver perfil
                    </a>
                    <button
                      onClick={handleLogout}
                      className="block w-full rounded px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <a
                href="/login"
                className="hidden whitespace-nowrap rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-hover md:inline-flex"
              >
                Iniciar sesión
              </a>
            )}

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => {
                setUserMenuOpen(false);
                setMenuOpen((value) => !value);
              }}
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
              className="flex h-11 w-11 items-center justify-center rounded-lg text-brand transition-colors hover:bg-panel md:hidden"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                {menuOpen ? (
                  <path d="M6 6l12 12M18 6L6 18" />
                ) : (
                  <path d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>
      </header>

      <div
        className={`fixed inset-0 z-[80] md:hidden ${
          menuOpen ? "" : "pointer-events-none"
        }`}
        aria-hidden={!menuOpen}
        inert={!menuOpen}
      >
        <button
          type="button"
          tabIndex={menuOpen ? 0 : -1}
          aria-label="Cerrar menú"
          onClick={closeMenu}
          className={`absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] transition-opacity duration-300 ${
            menuOpen ? "opacity-100" : "opacity-0"
          }`}
        />

        <aside
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className={`absolute right-0 top-0 flex h-full w-[min(21rem,88vw)] flex-col border-l border-border bg-background shadow-[-18px_0_45px_-20px_rgba(15,23,42,0.45)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            menuOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <Link
              href="/"
              onClick={closeMenu}
              className="flex items-center gap-2.5"
            >
              <LogoSanta size={36} />
              <span className="text-base font-semibold tracking-tight">
                Innovate Academy
              </span>
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeMenu}
              aria-label="Cerrar menú"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-brand transition-colors hover:bg-panel"
            >
              <svg
                className="h-5 w-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <nav
            className="flex-1 overflow-y-auto px-4 py-4"
            aria-label="Navegación móvil"
          >
            <ul className="flex flex-col gap-1 text-sm">
              {LINKS.map((link) => (
                <li key={link.href}>
                  {link.requiresAuth && !user && !loading ? (
                    <a
                      href="/login"
                      onClick={closeMenu}
                      className="flex items-center rounded-xl px-3 py-3 text-muted hover:bg-panel hover:text-foreground"
                    >
                      {link.label}
                      <LockIcon />
                    </a>
                  ) : (
                    <Link
                      href={link.href}
                      onClick={closeMenu}
                      className={`block rounded-xl px-3 py-3 ${
                        pathname === link.href
                          ? "bg-panel font-semibold text-brand"
                          : "text-muted hover:bg-panel hover:text-foreground"
                      }`}
                    >
                      {link.label}
                    </Link>
                  )}
                </li>
              ))}
              <li>
                <Link
                  href="/comunidad"
                  onClick={closeMenu}
                  className={`block rounded-xl px-3 py-3 ${
                    pathname === "/comunidad"
                      ? "bg-panel font-semibold text-brand"
                      : "text-muted hover:bg-panel hover:text-foreground"
                  }`}
                >
                  Comunidad
                </Link>
              </li>
            </ul>

            <div className="mt-6 border-t border-border pt-5">
              {loading ? (
                <p className="px-1 text-xs text-muted">Comprobando sesión…</p>
              ) : user ? (
                <>
                  <div className="flex items-center gap-3 rounded-xl border border-border bg-white p-3">
                    {user.picture ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.picture}
                        alt={user.name}
                        className="h-9 w-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-muted">
                        {user.email}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-col gap-1 text-sm">
                    <a
                      href="/dashboard"
                      onClick={closeMenu}
                      className="block rounded-xl px-3 py-3 text-gray-700 hover:bg-panel"
                    >
                      Mi panel
                    </a>
                    <a
                      href="/perfil"
                      onClick={closeMenu}
                      className="block rounded-xl px-3 py-3 text-gray-700 hover:bg-panel"
                    >
                      Ver perfil
                    </a>
                    <button
                      onClick={handleLogout}
                      className="block w-full rounded-xl px-3 py-3 text-left text-red-600 hover:bg-red-50"
                    >
                      Cerrar sesión
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="px-1 text-xs font-semibold uppercase tracking-widest text-muted">
                    Acceso de alumnos
                  </p>
                  <p className="mt-1 px-1 text-xs leading-relaxed text-muted">
                    Puedes ver la web sin iniciar sesión. Entra solo si quieres
                    acceder a tu panel o matricularte.
                  </p>
                  <a
                    href="/login"
                    onClick={closeMenu}
                    className="mt-3 flex items-center justify-center rounded-lg border border-border bg-white px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:border-brand/30 hover:bg-panel"
                  >
                    Iniciar sesión con Google
                  </a>
                </>
              )}
            </div>
          </nav>
        </aside>
      </div>
    </>
  );
}
