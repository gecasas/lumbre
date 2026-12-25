/** Cómo se tacha un texto de varios renglones. Funciones puras: lo medido entra como parámetro. */
export interface Trozo { x: number; y: number; ancho: number; alto: number }

/** Junta los trozos del mismo renglón: un texto con una parte en negrita da varios. */
export function renglones(trozos: readonly Trozo[]): Trozo[] {
  const lineas: Trozo[] = []
  for (const t of trozos) {
    if (t.ancho < 1) continue
    const centro = t.y + t.alto / 2
    const suya = lineas.find((l) => centro > l.y && centro < l.y + l.alto)
    if (!suya) lineas.push({ ...t })
    else {
      const derecha = Math.max(suya.x + suya.ancho, t.x + t.ancho)
      suya.x = Math.min(suya.x, t.x)
      suya.ancho = derecha - suya.x
    }
  }
  return lineas.sort((a, b) => a.y - b.y)
}

const [POR_PIXEL, MINIMO, MAXIMO] = [1.1, 260, 800]
/** Cuándo empieza y cuánto tarda cada renglón: a la misma velocidad, uno detrás de otro y sin eternizarse. */
export function tiempos(anchos: readonly number[]): { tramos: { espera: number; dura: number }[]; total: number } {
  const largo = anchos.reduce((a, b) => a + b, 0)
  const total = largo ? Math.min(MAXIMO, Math.max(MINIMO, largo * POR_PIXEL)) : 0
  let espera = 0
  const tramos = anchos.map((a) => {
    const dura = (a / largo) * total
    const tramo = { espera, dura }
    espera += dura
    return tramo
  })
  return { tramos, total }
}
