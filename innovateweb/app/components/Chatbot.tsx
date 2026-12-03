"use client";

import { useState, useEffect } from "react";

const CHATBOT_URL = "https://chatbot-cursos-innovate.zapier.app/";

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://cdn.zapier.com/chatbot/embed.js";
    script.async = true;
    script.onload = () => setIsLoaded(true);
    document.head.appendChild(script);

    return () => {
      const existingScript = document.querySelector('script[src="https://cdn.zapier.com/chatbot/embed.js"]');
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, []);

  const toggleChatbot = () => {
    setIsOpen(!isOpen);
  };

  return (
    <>
      <button
        onClick={toggleChatbot}
        className={`fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-lg transition-all hover:bg-brand-hover hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${isOpen ? "rotate-45" : ""}`}
        aria-label={isOpen ? "Cerrar chatbot" : "Abrir chatbot"}
        aria-expanded={isOpen}
      >
        <svg
          className="h-7 w-7"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          {isOpen ? (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          ) : (
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h4M8 12a2 2 0 110-4h4a2 2 0 110 4H8v4M8 12v4"
            />
          )}
        </svg>
      </button>

      {isOpen && (
        <div className="fixed bottom-6 right-6 z-40 w-full max-w-md sm:max-w-lg">
          <div className="rounded-xl border border-border bg-white shadow-xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-border bg-brand px-4 py-3">
              <h3 className="text-sm font-semibold text-white">Asistente Innovate</h3>
              <button
                onClick={toggleChatbot}
                className="rounded-lg p-1.5 text-white transition-colors hover:bg-brand-hover"
                aria-label="Cerrar chatbot"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="relative h-[500px] sm:h-[600px]">
              <iframe
                src={CHATBOT_URL}
                title="Chatbot Innovate Academy"
                className="w-full h-full border-0"
                allow="clipboard-write"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
              />
            </div>
          </div>
        </div>
      )}

      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/20 md:hidden"
          onClick={toggleChatbot}
          aria-hidden="true"
        />
      )}
    </>
  );
}