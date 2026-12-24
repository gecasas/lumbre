import type { Ambiente, Aparicion, Escena, EscenaMontada } from './escena'
import { alLatirALaVista } from './latido'
import type { Sorpresa } from './sorpresa'

export interface Motor {
  ambiente(a: Ambiente): void
  /** Saca una sorpresa, o quita la que haya. `alVer` avisa cuando ya se ha visto un momento. */
  lanzar(sorpresa: Sorpresa | null, alVer?: () => void, alAcabar?: () => void, forma?: number): void
  destruir(): void
}

/** Fotogramas pintados desde el arranque: lo lee el panel de desarrollo. */
export const contador = { fotogramas: 0, msPintando: 0 }

/** Píxeles de pantalla por píxel de la escena: siempre entero. */
export const factorDeEscala = (densidad: number, anchoCss: number): number =>
  Math.max(1, Math.round((anchoCss >= 2400 ? 4 : 3) * densidad))

/** Tres segundos en pantalla: ya cuenta como vista. */
const VISTA = 36

export function crearMotor(lienzo: HTMLCanvasElement, marco: HTMLElement, escena: Escena): Motor {
  const ctx = lienzo.getContext('2d', { alpha: false })!
  let montada: EscenaMontada | undefined
  let actual: Ambiente | undefined
  let tic = 0
  let actuacion: { sorpresa: Sorpresa; como: Aparicion; t: number; dura: number; alVer?: (() => void) | undefined; alAcabar?: (() => void) | undefined } | undefined
  let dejarDeLatir: (() => void) | undefined

  const pintar = () => {
    if (!montada || !actual) return
    const inicio = performance.now()
    montada.pintar(ctx, tic, actuacion?.t)
    contador.fotogramas++
    contador.msPintando += performance.now() - inicio
  }
  /** Solo corre mientras el paisaje se ve: si se baja por la página, la sorpresa espera. */
  const avanzar = () => {
    if (!actuacion) return
    actuacion.t++
    if (actuacion.t === VISTA) actuacion.alVer?.()
    if (actuacion.t < actuacion.dura) return
    const { alAcabar } = actuacion
    actuacion = undefined
    montada?.actuar(null)
    alAcabar?.()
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
    // Con otro ancho el recorrido es otro: la sorpresa sigue por donde le toque.
    if (actual && actuacion) actuacion.dura = montada.actuar(actuacion.sorpresa, actuacion.como)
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
          avanzar()
          pintar()
        })
    },
    lanzar(sorpresa, alVer, alAcabar, forma) {
      const como = { semilla: Math.floor(Math.random() * 2 ** 31), forma: forma ?? Math.floor(Math.random() * (sorpresa?.formas?.length ?? 1)) }
      const dura = (actual && montada?.actuar(sorpresa, como)) ?? 0
      actuacion = sorpresa && dura ? { sorpresa, como, t: 0, dura, alVer, alAcabar } : undefined
    },
    destruir() {
      dejarDeLatir?.()
      observador.disconnect()
    },
  }
}
