/** Momento de luz: mezcla escalonada entre dos paletas según la altura del sol. */

export type Momento = 'noche' | 'alba' | 'dia' | 'atardecer' | 'crepusculo'

export interface Luz {
  desde: Momento
  hasta: Momento
  /** 0..1 en saltos de 1/ESCALONES: los colores cambian a golpes, no en continuo. */
  mezcla: number
}

const ESCALONES = 6
const MANANA: readonly [number, Momento][] = [[-13, 'noche'], [-1, 'alba'], [11, 'dia']]
const TARDE: readonly [number, Momento][] = [[-14, 'noche'], [-6, 'crepusculo'], [2, 'atardecer'], [12, 'dia']]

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
