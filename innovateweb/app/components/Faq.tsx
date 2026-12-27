"use client";

import Link from "next/link";
import { useState } from "react";

const FAQS = [
  {
    pregunta: "¿Cómo me matriculo y cómo se realiza el pago?",
    respuesta:
      "Eliges el curso o pack, entras con tu cuenta web de Google, completas el formulario de matrícula, aceptas las condiciones y realizas un pago único por curso completo a través de Stripe Checkout. Tu plaza queda confirmada al instante cuando Stripe verifica el pago.",
  },
  {
    pregunta: "¿Puedo desistir del contrato o pedir un reembolso?",
    respuesta:
      "Sí. Tienes 14 días naturales desde la contratación para desistir sin indicar el motivo desde Mi Curso o la página de desistimiento. Antes del inicio de la cohorte se devuelve el 100 %; si el curso ya comenzó, se abona la parte proporcional a las sesiones restantes.",
    enlace: {
      href: "/desistimiento",
      label: "Ver la política de desistimiento y reembolso",
    },
  },
  {
    pregunta: "¿Dónde son las clases y qué pasa con el certificado?",
    respuesta:
      "Las clases son en directo por Google Meet en grupos reducidos (10 a 15 alumnos). Al finalizar con proyecto final recibirás un certificado propio de Innovate Academy (no es un título oficial).",
  },
  {
    pregunta: "¿Cómo se comunican el profesor y los alumnos?",
    respuesta:
      "Las sesiones son en vivo por Google Meet y el seguimiento académico se realiza desde Mi Curso y nuestro canal de mensajería web moderado (sin exponer teléfonos personales de menores) y el correo de Soporte.",
  },
  {
    pregunta: "¿Cómo funciona la matrícula de menores de edad?",
    respuesta:
      "Para menores de 18 años, el padre, madre o tutor legal debe completar la matrícula, contratar, pagar y aceptar las condiciones.",
    enlace: {
      href: "/familias",
      label: "Ver información para familias",
    },
  },
];

export default function Faq() {
  const [abierta, setAbierta] = useState<number | null>(null);

  return (
    <div className="mt-6 flex max-w-3xl flex-col gap-3 sm:mt-8">
      {FAQS.map((item, index) => {
        const isOpen = abierta === index;

        return (
          <div
            key={item.pregunta}
            className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
              isOpen
                ? "border-brand/25 shadow-[0_14px_34px_-26px_rgba(59,130,246,0.75)]"
                : "border-border"
            }`}
          >
            <button
              type="button"
              onClick={() => setAbierta(isOpen ? null : index)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-[13px] font-semibold leading-snug transition-colors hover:bg-gray-50 sm:px-5 sm:text-sm"
            >
              <span>{item.pregunta}</span>
              <span
                aria-hidden="true"
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-panel text-base font-medium text-brand transition-transform duration-300 motion-reduce:transition-none ${
                  isOpen ? "rotate-45" : ""
                }`}
              >
                +
              </span>
            </button>
            <div
              className={`grid transition-all duration-300 ease-out motion-reduce:transition-none ${
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <p className="px-4 pb-4 text-[13px] leading-relaxed text-muted sm:px-5 sm:pb-5 sm:text-sm">
                  {item.respuesta}
                  {"enlace" in item && item.enlace ? (
                    <>
                      {" "}
                      <Link
                        href={item.enlace.href}
                        className="font-semibold text-brand hover:text-brand-hover"
                      >
                        {item.enlace.label}
                      </Link>
                      .
                    </>
                  ) : null}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
