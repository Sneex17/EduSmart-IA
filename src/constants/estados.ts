export const ESTADO = {
  GENERADA: 3,
  ASIGNADA: 4,
  COMPLETADA: 6,
} as const;

export const estadoLabel: Record<number, string> = {
  [ESTADO.GENERADA]: "Generada",
  [ESTADO.ASIGNADA]: "Asignada",
  [ESTADO.COMPLETADA]: "Completada",
};