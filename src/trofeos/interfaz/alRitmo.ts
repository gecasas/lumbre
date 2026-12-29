import { alLatir } from '../../paisaje/latido'

/** Lo que dura casi todo el aviso. La entrada y la salida, en los estilos modernos, van sueltas: son medio segundo. */
const AMBIENTE = '.logro-brillo, .logro-rayos, .logro-chispa'
/** De lo ambiental, lo que va despacio: le basta uno de cada dos fotogramas. */
const LENTO = '.logro-rayos, .logro-chispa'

/**
 * Mueve el aviso en los mismos fotogramas que el paisaje. Una animación suelta obliga a presentar la ventana
 * entera 60 veces por segundo, y con el aviso a la vista la app pasaba del 15 al 50 % de un núcleo.
 */
export function alRitmo(caja: HTMLElement, todo: boolean): () => void {
  const desde = new Map<Animation, number>()
  let vez = 0
  return alLatir(() => {
    const ahora = performance.now()
    const descansa = vez++ % 2 === 1
    for (const a of caja.getAnimations({ subtree: true })) {
      const pieza = (a.effect as KeyframeEffect | null)?.target
      if (!pieza || (!todo && !pieza.matches(AMBIENTE))) continue
      const nueva = !desde.has(a)
      if (nueva) {
        a.pause()
        desde.set(a, ahora)
      }
      if (nueva || !descansa || !pieza.matches(LENTO)) a.currentTime = ahora - desde.get(a)!
    }
  })
}
