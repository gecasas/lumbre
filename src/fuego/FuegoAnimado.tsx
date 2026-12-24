import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { ModoFuego } from '../habitos/ayer'
import { leerFactor } from '../paisaje/escala'
import { leerTic } from '../paisaje/latido'
import { aLienzo, Capa, empaquetar, umbral } from '../paisaje/rejilla'
import { duracion, FPS, fuerzaEn, MARCO, pintarAnimacion } from './animacion'
import type { Animacion } from './cuando'
import { dibujarFuego } from './dibujo'
import { cuadroDe, Fuego } from './Fuego'

/** Lo último que se pintó: si otra animación la corta, sigue desde ahí. */
export interface Rastro {
  capa: Capa
  fuerza: number
}
/** Fotogramas en los que lo de antes se deshace sobre lo nuevo. */
const FUNDIDO = 4

function quieto(nivel: number, modo: ModoFuego, cuadro: number): Capa {
  const capa = new Capa(MARCO.ancho, MARCO.alto)
  const { rejilla, paleta } = dibujarFuego(nivel, modo, cuadro, { marco: MARCO })
  const tintas = paleta.map((c) => (c ? empaquetar(c) : 0))
  rejilla.celdas.forEach((celda, i) => (capa.datos[i] = tintas[celda]!))
  return capa
}

function Lienzo({ animacion: a, fase, rastro, alAcabar }: { animacion: Animacion; fase: number; rastro: RefObject<Rastro | null>; alAcabar: () => void }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const fin = useRef(alAcabar)
  useLayoutEffect(() => {
    fin.current = alAcabar
  })
  useLayoutEffect(() => {
    const factor = leerFactor()
    const c = lienzo.current!
    // A su tamaño en pantalla: WebKit difumina un lienzo ampliado aunque se le pida `pixelated`.
    c.width = MARCO.ancho * factor
    c.height = MARCO.alto * factor
    const ctx = c.getContext('2d')!
    ctx.imageSmoothingEnabled = false
    const previo = rastro.current ?? { capa: quieto(a.desde, a.prendido ? 'encendido' : 'apagado', cuadroDe(leerTic(), fase)), fuerza: a.prendido ? 1 : 0 }
    const capa = new Capa(MARCO.ancho, MARCO.alto)
    const dura = duracion(a)
    const empieza = performance.now()
    let pintado = -1
    let peticion = 0
    const pintar = () => {
      const k = Math.min(dura, Math.floor(((performance.now() - empieza) / 1000) * FPS))
      if (k !== pintado) {
        pintado = k
        pintarAnimacion(capa, a, k, cuadroDe(leerTic(), fase), previo.fuerza)
        if (k < FUNDIDO) capa.datos.forEach((_, i) => {
          if (umbral(i % MARCO.ancho, Math.floor(i / MARCO.ancho)) > (k + 0.5) / FUNDIDO) capa.datos[i] = previo.capa.datos[i]!
        })
        rastro.current = { capa, fuerza: fuerzaEn(a, k / dura, previo.fuerza) }
        ctx.clearRect(0, 0, c.width, c.height)
        ctx.drawImage(aLienzo(capa), 0, 0, c.width, c.height)
      }
      if (k < dura) peticion = requestAnimationFrame(pintar)
      else {
        rastro.current = null
        fin.current()
      }
    }
    pintar()
    return () => cancelAnimationFrame(peticion)
  }, [a, fase, rastro])
  return <canvas ref={lienzo} className="fuego-lienzo" aria-hidden="true" />
}

interface Props {
  nivel: number
  modo: ModoFuego
  fase: number
  /** Cada una es un objeto nuevo, aunque sea la misma otra vez. */
  animacion: Animacion | null
  rastro: RefObject<Rastro | null>
  alAcabar: () => void
}

/** El fuego de siempre y, mientras dura una animación, un lienzo encima que lo sustituye. */
export function FuegoAnimado({ nivel, modo, fase, animacion, rastro, alAcabar }: Props) {
  return (
    <span className="fuego-sitio">
      <Fuego nivel={nivel} modo={modo} fase={fase} tapado={!!animacion} />
      {animacion && <Lienzo animacion={animacion} fase={fase} rastro={rastro} alAcabar={alAcabar} />}
    </span>
  )
}
