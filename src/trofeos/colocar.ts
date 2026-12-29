/** Dónde sale el aviso: arriba a la derecha, por debajo de lo que se pueda pulsar o leer ahí. Función pura. */
export interface Franja { arriba: number; abajo: number }
export const MARGEN = 12

/** `null` si no hay sitio libre: entonces sale arriba y deja pasar los clics. */
export function dondeCabe(alto: number, hasta: number, ocupado: readonly Franja[]): number | null {
  const candidatos = [MARGEN, ...ocupado.map((f) => f.abajo + MARGEN)].filter((y) => y >= MARGEN && y + alto <= hasta).sort((a, b) => a - b)
  return candidatos.find((y) => ocupado.every((f) => f.abajo <= y || f.arriba >= y + alto)) ?? null
}
