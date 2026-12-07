export interface ChatLink {
  texto: string;
  href: string;
}

export interface ChatEntry {
  id: string;
  categoria: string;
  preguntas: string[];
  respuesta: string;
  palabrasClave: string[];
  enlaces?: ChatLink[];
}

export interface ChatKnowledgeFile {
  version: string;
  actualizado: string;
  entradas: ChatEntry[];
}
