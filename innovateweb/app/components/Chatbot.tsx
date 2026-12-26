"use client";

import ChatWidget from "./chat/ChatWidget";
import { CHATBOT_SUGERENCIAS } from "@/app/lib/chatbot/config";
import { CHATBOT_ENTRIES } from "@/app/lib/chatbot/knowledge";

export default function Chatbot() {
  return (
    <ChatWidget
      entradas={CHATBOT_ENTRIES}
      sugerenciasIniciales={CHATBOT_SUGERENCIAS}
    />
  );
}
