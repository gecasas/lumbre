/** Lo que CSS no sabe hacer solo: despedir lo que React ya ha quitado. Las duraciones están en `estilos/movimiento.css`. */
import { useLayoutEffect, type RefObject } from 'react'

export const movimientoReducido = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lo que dura una despedida, con margen: si la animación no avisa, la copia se quita igual. */
const LIMITE = 400
/** Lo que se ha visto menos que esto no se despide. */
const VISTO = 100

/** Una copia solo para mirar: ni recibe clics ni existe para el teclado o el lector de pantalla. */
export function copiar(e: HTMLElement): HTMLElement {
  const copia = e.cloneNode(true) as HTMLElement
  // Lo escrito en un campo no viaja con la copia.
  const campos = e.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea')
  copia.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input, textarea').forEach((x, i) => {
    x.value = campos[i]!.value
    if (x instanceof HTMLInputElement) x.checked = (campos[i] as HTMLInputElement).checked
  })
  // Con el mismo nombre, un `radio` de la copia desmarcaría el de verdad.
  for (const x of [copia, ...copia.querySelectorAll('[name], [id]')]) {
    x.removeAttribute('name')
    x.removeAttribute('id')
  }
  copia.inert = true
  copia.setAttribute('aria-hidden', 'true')
  return copia
}

/**
 * Deja una copia que se desvanece mientras lo de verdad ya se ha ido. La acción no espera, y la copia ni recibe
 * clics ni existe para el teclado o el lector de pantalla.
 */
export function despedir(e: HTMLElement): void {
  if (movimientoReducido() || document.hidden) return
  const { left, top, width, height } = e.getBoundingClientRect()
  if (!width || top > innerHeight || top + height < 0) return
  const copia = copiar(e)
  copia.classList.add('se-va')
  Object.assign(copia.style, { position: 'fixed', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, margin: '0', right: 'auto', bottom: 'auto', maxHeight: 'none' })
  const modal = e.matches('dialog:modal')
  const velo = modal ? document.createElement('div') : null
  if (velo) velo.className = 'velo-se-va'
  // Lo desplazado sigue desplazado: si no, el formulario saltaría arriba al cerrarse.
  const bajado = e.scrollTop
  document.body.append(...(velo ? [velo, copia] : [copia]))
  copia.scrollTop = bajado
  const quitar = () => {
    copia.remove()
    velo?.remove()
  }
  copia.addEventListener('animationend', (a) => a.target === copia && quitar())
  setTimeout(quitar, LIMITE)
}

/** Para lo que se quita sin más: paneles, avisos y partes que se pliegan. */
export function useDespedida(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const e = ref.current
    const desde = performance.now()
    return () => {
      if (e && performance.now() - desde > VISTO) despedir(e)
    }
  }, [ref])
}
