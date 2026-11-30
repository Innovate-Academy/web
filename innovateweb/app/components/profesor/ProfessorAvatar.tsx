"use client";

import { useState } from "react";

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte.charAt(0).toUpperCase())
    .join("");
}

export default function ProfessorAvatar({
  nombre,
  src,
}: {
  nombre: string;
  src: string | null;
}) {
  const [error, setError] = useState(false);

  if (!src || error) {
    return (
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-panel text-sm font-bold text-brand">
        {iniciales(nombre)}
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={nombre}
      onError={() => setError(true)}
      className="h-12 w-12 shrink-0 rounded-full object-cover"
    />
  );
}
