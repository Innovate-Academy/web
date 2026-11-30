import { ESTADOS_INFO } from "@/app/lib/professor";

export default function EstadoBadge({ estado }: { estado: string }) {
  const info = ESTADOS_INFO[estado] ?? {
    etiqueta: estado || "—",
    clase: "bg-gray-100 text-gray-700",
    punto: "bg-gray-400",
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${info.clase}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${info.punto}`} />
      {info.etiqueta}
    </span>
  );
}
