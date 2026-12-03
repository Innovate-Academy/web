"use client";

import { useEffect } from "react";

export default function Chatbot() {
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://agents.flozic.ai/w/agent_ytp76lir0ci2/widget.js";
    script.async = true;
    script.setAttribute("data-bot-id", "agent_ytp76lir0ci2");
    document.head.appendChild(script);

    return () => {
      const existingScript = document.querySelector('script[src="https://agents.flozic.ai/w/agent_ytp76lir0ci2/widget.js"]');
      if (existingScript) {
        existingScript.remove();
      }
    };
  }, []);

  return null;
}