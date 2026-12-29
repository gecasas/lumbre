import type { Ambiente, EnEscena, Escena, EscenaMontada } from './escena'
import { alLatirALaVista } from './latido'
import { crearMirada, MIRAR, type Mirada, type Senal } from './mirada'
import type { Sorpresa } from './sorpresa'

/** Una sorpresa en marcha. Cada lanzamiento es un objeto nuevo, aunque sea la misma. */
export interface Actuacion {
  sorpresa: Sorpresa
  /** Cuál de sus formas. */
  forma: number
  /** Cuando lleva un momento en marcha, se vea o no. */
  alSalir?: () => void
  /** Lo que se consigue al verla, y cómo se sabe que ya se reconoce. */
  senales?: readonly Senal[]
  /** Se ha visto de verdad y ya se reconoce: una vez por cada señal. */
  alVer?: (id: string) => void
  alAcabar: () => void
}

export interface Motor {
  ambiente(a: Ambiente): void
  /** Lo que tiene que haber en marcha: saca las nuevas, sigue con las que ya estaban y quita las que falten. */
  lanzar(actuaciones: readonly Actuacion[]): void
  destruir(): void
}

/** Fotogramas pintados desde el arranque: lo lee el panel de desarrollo. */
export const contador = { fotogramas: 0, msPintando: 0 }

/** Píxeles de pantalla por píxel de la escena: siempre entero. */
export const factorDeEscala = (densidad: number, anchoCss: number): number =>
  Math.max(1, Math.round((anchoCss >= 2400 ? 4 : 3) * densidad))

/** Tres segundos en marcha: ya cuenta para que la siguiente se espere. */
const SALIDA = 36

export function crearMotor(lienzo: HTMLCanvasElement, marco: HTMLElement, escena: Escena): Motor {
  const ctx = lienzo.getContext('2d', { alpha: false })!
  let montada: EscenaMontada | undefined
  let actual: Ambiente | undefined
  let tic = 0
  let enEscena: (EnEscena & { de: Actuacion; mirada: Mirada })[] = []
  let dejarDeLatir: (() => void) | undefined

  const pintar = () => {
    if (!montada || !actual) return
    const inicio = performance.now()
    montada.pintar(ctx, tic)
    contador.fotogramas++
    contador.msPintando += performance.now() - inicio
  }
  /** Las filas del dibujo que se están viendo, o nada si algo lo tapa. */
  const filasALaVista = (): readonly [number, number] | null => {
    if (document.hidden || document.querySelector('dialog[open]')) return null
    const { top, height } = lienzo.getBoundingClientRect()
    const pixel = height / escena.alto
    const [desde, hasta] = [Math.max(0, Math.ceil(-top / pixel)), Math.min(escena.alto, Math.floor((innerHeight - top) / pixel))]
    return hasta > desde ? [desde, hasta] : null
  }
  /** Solo corre mientras el paisaje se ve: si se baja por la página, las sorpresas esperan. */
  const avanzar = () => {
    const acaban = enEscena.filter((e) => {
      if (e.medir) for (const id of e.mirada.mirar(e.t, e.aLaVista ?? 0)) e.de.alVer?.(id)
      if (++e.t === SALIDA) e.de.alSalir?.()
      e.medir = e.t % MIRAR === 0 && e.mirada.falta(e.t) ? filasALaVista() : null
      return e.t >= e.dura
    })
    if (!acaban.length) return
    enEscena = enEscena.filter((e) => !acaban.includes(e))
    montada?.actuar(enEscena)
    for (const e of acaban) e.de.alAcabar()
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
    // Con otro ancho el recorrido es otro: cada una sigue por donde le toque.
    if (actual) montada.actuar(enEscena)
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
    lanzar(actuaciones) {
      const siguen = enEscena.filter((e) => actuaciones.includes(e.de))
      const nuevas = actuaciones.filter((a) => !siguen.some((e) => e.de === a)).map((de) => ({ de, sorpresa: de.sorpresa, forma: de.forma, semilla: Math.floor(Math.random() * 2 ** 31), t: 0, dura: Infinity, mirada: crearMirada(de.senales ?? []) }))
      enEscena = [...siguen, ...nuevas]
      if (actual) montada?.actuar(enEscena)
    },
    destruir() {
      dejarDeLatir?.()
      observador.disconnect()
    },
  }
}
