import type { Paso } from './pasos'

export interface Rect { x: number; y: number; ancho: number; alto: number }
interface Medida { ancho: number; alto: number }

/** Aire alrededor de lo resaltado, entre eso y la tarjeta, y hasta el borde de la ventana. */
const AIRE = 9
const HUECO = 15
const BORDE = 12

const entre = (n: number, min: number, max: number): number => Math.max(min, Math.min(n, Math.max(min, max)))
/** Lo que queda para resaltar con la tarjeta encima o debajo. */
const libre = (v: Medida, t: Medida): number => v.alto - t.alto - HUECO - BORDE

/** Hasta dónde bajar la página para que se vean la zona y la tarjeta. `y` se cuenta desde lo alto de la página. */
export function dondeBajar(y: number, alto: number, v: Medida, t: Medida, corte: Paso['corte']): number {
  const total = alto + 2 * AIRE
  if (total <= libre(v, t)) return y - AIRE - (v.alto - total - HUECO - t.alto) / 2
  return corte === 'principio' ? y - AIRE : y + alto + AIRE - v.alto
}

/** El trozo iluminado y la esquina de la tarjeta, que nunca se pisan. Sin zona, la tarjeta va en el centro. */
export function colocar(zona: Rect | null, v: Medida, t: Medida, corte: Paso['corte']): { hueco: Rect | null; x: number; y: number } {
  if (!zona) return { hueco: null, x: (v.ancho - t.ancho) / 2, y: (v.alto - t.alto) / 2 }
  const izquierda = Math.max(0, zona.x - AIRE)
  const derecha = Math.min(v.ancho, zona.x + zona.ancho + AIRE)
  let arriba = Math.max(0, zona.y - AIRE)
  let abajo = Math.min(v.alto, zona.y + zona.alto + AIRE)
  const x = entre(izquierda, BORDE, v.ancho - t.ancho - BORDE)
  let y = abajo + HUECO
  if (y + t.alto + BORDE > v.alto) {
    if (arriba - HUECO - t.alto >= BORDE) y = arriba - HUECO - t.alto
    else if (corte === 'principio') {
      abajo = Math.max(arriba, libre(v, t))
      y = v.alto - t.alto - BORDE
    } else {
      y = BORDE
      arriba = Math.min(abajo, BORDE + t.alto + HUECO)
    }
  }
  return { hueco: { x: izquierda, y: arriba, ancho: Math.max(0, derecha - izquierda), alto: Math.max(0, abajo - arriba) }, x, y }
}
