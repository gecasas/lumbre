import type { Ambiente, Escena, EscenaMontada } from './escena'
import { alLatirALaVista } from './latido'

export interface Motor {
  ambiente(a: Ambiente): void
  destruir(): void
}

/** Fotogramas pintados desde el arranque: lo lee el panel de desarrollo. */
export const contador = { fotogramas: 0, msPintando: 0 }

/** Píxeles de pantalla por píxel de la escena: siempre entero. */
export const factorDeEscala = (densidad: number, anchoCss: number): number =>
  Math.max(1, Math.round((anchoCss >= 2400 ? 4 : 3) * densidad))

export function crearMotor(lienzo: HTMLCanvasElement, marco: HTMLElement, escena: Escena): Motor {
  const ctx = lienzo.getContext('2d', { alpha: false })!
  let montada: EscenaMontada | undefined
  let actual: Ambiente | undefined
  let tic = 0
  let dejarDeLatir: (() => void) | undefined

  const pintar = () => {
    if (!montada || !actual) return
    const inicio = performance.now()
    montada.pintar(ctx, tic)
    contador.fotogramas++
    contador.msPintando += performance.now() - inicio
  }
  const medir = () => {
    const densidad = window.devicePixelRatio || 1
    const factor = factorDeEscala(densidad, marco.clientWidth)
    const ancho = Math.ceil((marco.clientWidth * densidad) / factor)
    if (ancho === 0) return
    lienzo.style.width = `${(ancho * factor) / densidad}px`
    lienzo.style.height = `${(escena.alto * factor) / densidad}px`
    if (montada && lienzo.width === ancho) return
    lienzo.width = ancho
    lienzo.height = escena.alto
    montada = escena.montar(ancho)
    if (actual) montada.preparar(actual)
    pintar()
  }

  const observador = new ResizeObserver(medir)
  observador.observe(marco)
  medir()

  return {
    ambiente(a) {
      actual = a
      montada?.preparar(a)
      if (dejarDeLatir) pintar()
      else
        dejarDeLatir = alLatirALaVista(marco, (t) => {
          tic = t
          pintar()
        })
    },
    destruir() {
      dejarDeLatir?.()
      observador.disconnect()
    },
  }
}
