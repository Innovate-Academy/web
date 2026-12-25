"use client";

import { useEffect, useState } from "react";

type Saludo = "Buen día" | "Buenas tardes" | "Buenas noches";

function saludoSegunHora(fecha: Date): Saludo {
  const hora = fecha.getHours();

  if (hora >= 6 && hora < 12) return "Buen día";
  if (hora >= 12 && hora < 20) return "Buenas tardes";

  return "Buenas noches";
}

export default function ProfessorGreeting({ nombre }: { nombre: string }) {
  const [saludo, setSaludo] = useState<Saludo | null>(null);

  useEffect(() => {
    const actualizar = () => setSaludo(saludoSegunHora(new Date()));

    actualizar();
    const intervalo = window.setInterval(actualizar, 60_000);

    return () => window.clearInterval(intervalo);
  }, []);

  return (
    <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
      {saludo ? `${saludo}, profesor ${nombre}` : `Hola, profesor ${nombre}`}
    </h1>
  );
}
