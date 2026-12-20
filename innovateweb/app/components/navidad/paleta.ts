export const NAVIDAD = {
  rojo: { base: "#c72c3c", oscuro: "#9c2030", claro: "#e35a65", patron: "#f7e7c8", acento: "#e8a63a" },
  turquesa: { base: "#17836f", oscuro: "#0f5b4f", claro: "#33a38d", patron: "#f7e7c8", acento: "#e8a63a" },
  dorado: { base: "#e8a63a", oscuro: "#c98728", claro: "#f4c15d", patron: "#fff7e8", acento: "#c72c3c" },
  verde: { oscuro: "#0f5b4f", base: "#157a68", claro: "#1d917b", claro2: "#2aa38c", profundo: "#0f6b5c" },
  marron: { base: "#9a5534", oscuro: "#7b3f22", rama: "#7b4a2e", tronco: "#5f361f" },
  nieve: { base: "#f8f0e1", brillo: "#fffaf0", decor: "#f7e7c8", borde: "#e2d3b9" },
  azul: { marino: "#1b3b5a" },
  rosa: { base: "#e87a8a", oscuro: "#c95b6c", centro: "#d65d70" },
  naranja: { nariz: "#e8782f" },
  doradoBrillo: "#ecdcc4",
  doradoBrilloSuave: "#e3d2b8",
  blancoPompon: "#fffaf0",
} as const;

export type TonoBola = "rojo" | "turquesa" | "dorado";
