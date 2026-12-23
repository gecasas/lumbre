import type { Ambiente, Escena, EscenaMontada } from './escena'

const FPS = 12
const INTERVALO = 1000 / FPS
/** Medio cuadro de una pantalla de 60 Hz: compensa la espera media de requestAnimationFrame. */
const MARGEN_CUADRO = 8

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
  const quieto = matchMedia('(prefers-reduced-motion: reduce)')
  let montada: EscenaMontada | undefined
  let actual: Ambiente | undefined
  let tic = 0
  let espera = 0
  let cuadro = 0

  const pintar = () => {
    if (!montada || !actual) return
    const inicio = performance.now()
    montada.pintar(ctx, tic)
    contador.fotogramas++
    contador.msPintando += performance.now() - inicio
  }
  const parar = () => {
    clearTimeout(espera)
    cancelAnimationFrame(cuadro)
    espera = cuadro = 0
  }
  // El temporizador marca el ritmo y requestAnimationFrame evita pintar lo que nadie ve.
  // Se apunta a una hora fija y no a «dentro de 83 ms», para que los retrasos no se acumulen.
  let siguiente = 0
  const programar = () => {
    const ahora = performance.now()
    siguiente = Math.max(siguiente + INTERVALO, ahora)
    espera = window.setTimeout(() => {
      cuadro = requestAnimationFrame(() => {
        tic++
        pintar()
        programar()
      })
    }, siguiente - ahora - MARGEN_CUADRO)
  }
  const arrancar = () => {
    parar()
    if (document.hidden) return
    pintar()
    if (!quieto.matches) programar()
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
  document.addEventListener('visibilitychange', arrancar)
  quieto.addEventListener('change', arrancar)
  medir()

  return {
    ambiente(a) {
      const primera = !actual
      actual = a
      montada?.preparar(a)
      if (primera) arrancar()
      else pintar()
    },
    destruir() {
      parar()
      observador.disconnect()
      document.removeEventListener('visibilitychange', arrancar)
      quieto.removeEventListener('change', arrancar)
    },
  }
}
