/**
 * Lo que mide una miniatura. Siempre un número entero de píxeles de la pantalla por cada uno del dibujo, y siempre
 * dentro de su hueco. Antes había un mínimo de tres aunque no cupiera, y por eso el dragón se montaba sobre su vecino.
 */
export interface Hueco { ancho: number; alto: number }
/** En píxeles de CSS, sin el aire de alrededor. Los de `trofeos.css` son mayores: lo comprueba `miniaturas.test.ts`. */
export const HUECOS = { album: { ancho: 186, alto: 126 }, ficha: { ancho: 300, alto: 204 }, color: { ancho: 88, alto: 72 } } as const
/** Lo pequeño no crece más: se vería a bloques. */
const TOPE = 6

export function medidaEn(dibujo: { ancho: number; alto: number }, hueco: Hueco, densidad: number, tope = TOPE): Hueco & { factor: number } {
  const cabe = Math.min(hueco.ancho / dibujo.ancho, hueco.alto / dibujo.alto, tope) * densidad
  const factor = Math.max(1, Math.floor(cabe + 1e-6))
  return { ancho: (dibujo.ancho * factor) / densidad, alto: (dibujo.alto * factor) / densidad, factor }
}
/** El lado de un dibujo cuadrado lo más cerca posible de lo pedido, sin partir píxeles. */
export const ladoEntero = (lado: number, pixeles: number, densidad: number): number => (Math.max(1, Math.round((lado * densidad) / pixeles)) * pixeles) / densidad
