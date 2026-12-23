/** Momento de luz: mezcla escalonada entre dos paletas según la altura del sol. */

export type Momento = 'noche' | 'alba' | 'dia' | 'atardecer' | 'crepusculo'

export interface Luz {
  desde: Momento
  hasta: Momento
  /** 0..1 en saltos de 1/ESCALONES: los colores cambian a golpes, no en continuo. */
  mezcla: number
}

const ESCALONES = 6
const MANANA: readonly [number, Momento][] = [[-14, 'noche'], [-6, 'crepusculo'], [1, 'alba'], [5, 'alba'], [16, 'dia']]
const TARDE: readonly [number, Momento][] = [[-14, 'noche'], [-6, 'crepusculo'], [0, 'atardecer'], [6, 'atardecer'], [16, 'dia']]

/** Cuánto pesa la luz rasante y cálida del sol bajo, de 0 a 1. */
export function dorado(luz: Luz): number {
  const peso = (m: Momento) => (m === 'alba' || m === 'atardecer' ? 1 : 0)
  return peso(luz.desde) * (1 - luz.mezcla) + peso(luz.hasta) * luz.mezcla
}

export function luzPorAltura(altura: number, esManana: boolean): Luz {
  const tramos = esManana ? MANANA : TARDE
  let [previaAltura, previo] = tramos[0]!
  for (const [limite, momento] of tramos) {
    if (altura < limite) {
      const parte = Math.max(0, (altura - previaAltura) / (limite - previaAltura))
      return { desde: previo, hasta: momento, mezcla: Math.round(parte * ESCALONES) / ESCALONES }
    }
    previaAltura = limite
    previo = momento
  }
  return { desde: previo, hasta: previo, mezcla: 0 }
}
