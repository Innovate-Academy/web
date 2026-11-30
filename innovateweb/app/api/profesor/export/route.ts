import { getSession } from "@/app/lib/session";
import { esProfesor } from "@/app/lib/professor-role";
import {
  alcanceProfesor,
  filtrarPorAlcance,
  listarInscripciones,
  mensajeError,
} from "@/app/lib/professor-data";

export const dynamic = "force-dynamic";

function celda(valor: string): string {
  const limpio = String(valor ?? "").replace(/\r?\n/g, " ").trim();
  return `"${limpio.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const user = await getSession();

  if (!user) {
    return Response.json({ error: "No has iniciado sesión." }, { status: 401 });
  }

  if (!(await esProfesor(user.email))) {
    return Response.json(
      { error: "No tienes permiso para hacer esto." },
      { status: 403 }
    );
  }

  const params = new URL(request.url).searchParams;
  const estado = (params.get("estado") ?? "").trim();
  const curso = (params.get("curso") ?? "").trim();
  const busqueda = (params.get("q") ?? "").trim().toLowerCase();

  try {
    const [alcance, todas] = await Promise.all([
      alcanceProfesor(user.email),
      listarInscripciones(user.email),
    ]);

    let filtradas = filtrarPorAlcance(todas, alcance);

    if (estado) {
      filtradas = filtradas.filter((item) => item.estado === estado);
    }

    if (curso) {
      filtradas = filtradas.filter((item) => item.slug === curso);
    }

    if (busqueda) {
      filtradas = filtradas.filter((item) =>
        `${item.nombre} ${item.email} ${item.curso}`
          .toLowerCase()
          .includes(busqueda)
      );
    }

    const lineas = [
      ["Alumno", "Correo", "Curso", "Estado", "Inscrito", "Actualizado", "ID"],
      ...filtradas.map((item) => [
        item.nombre,
        item.email,
        item.curso,
        item.estado,
        item.fecha,
        item.actualizado,
        item.id,
      ]),
    ];

    const csv =
      "\uFEFF" + lineas.map((fila) => fila.map(celda).join(",")).join("\r\n");

    const hoy = new Date().toISOString().slice(0, 10);

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="inscripciones-${hoy}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return Response.json({ error: mensajeError(err) }, { status: 502 });
  }
}
