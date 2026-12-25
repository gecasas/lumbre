import { useEffect, useRef, type MouseEvent } from 'react'
import { alturaSol, astroVisible, diaDelSol, diaSolar, faseLunar, faseVista, type Lugar } from './astros'
import { epocaDe, epocaForzada, type Estacion, type Fiesta } from './estacion'
import type { Ambiente, Escena, Tiempo } from './escena'
import { luzPorAltura } from './luz'
import { crearMotor, factorDeEscala, type Motor } from './motor'
import type { Sorpresa } from './sorpresa'

export function calcularAmbiente(ahora: Date, tiempo: Tiempo, lugar: Lugar, epoca = epocaDe(ahora), deprisa = false): Ambiente {
  const altura = alturaSol(ahora, lugar)
  const { mediodia } = diaSolar(diaDelSol(ahora, lugar), lugar)
  return {
    luz: luzPorAltura(altura, ahora < mediodia),
    alturaSol: altura,
    astro: astroVisible(ahora, lugar),
    cenit: alturaSol(mediodia, lugar),
    faseLunar: faseVista(faseLunar(ahora), lugar),
    hora: ahora.getHours(),
    tiempo,
    epoca,
    deprisa,
  }
}

/** Una sorpresa en marcha. Cada lanzamiento es un objeto nuevo, aunque sea la misma. */
export interface Actuacion {
  sorpresa: Sorpresa
  /** Una de sus formas. Sin esto, al azar. */
  forma?: number | undefined
  alVer?: () => void
  alAcabar: () => void
}

interface Props {
  escena: Escena
  ahora: Date
  tiempo: Tiempo
  /** De dónde son el sol y la luna. El dibujo no cambia. */
  lugar: Lugar
  /** Otra época que la de la fecha: solo desde el panel secreto. */
  epoca?: Estacion | Fiesta | null
  /** Algo está forzado: la nieve va y viene en segundos. */
  deprisa?: boolean
  actuacion?: Actuacion | null
  /** Tres clics seguidos en el punto secreto de la escena. */
  alSecreto?: () => void
}

const TRES_CLICS = 1500

export function Paisaje({ escena, ahora, tiempo, lugar, epoca = null, deprisa = false, actuacion = null, alSecreto }: Props) {
  const marco = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const motor = useRef<Motor | null>(null)
  const clics = useRef<number[]>([])

  useEffect(() => {
    motor.current = crearMotor(lienzo.current!, marco.current!, escena)
    return () => motor.current?.destruir()
  }, [escena])

  const instante = ahora.getTime()
  useEffect(() => {
    motor.current?.ambiente(calcularAmbiente(new Date(instante), tiempo, lugar, epoca ? epocaForzada(epoca) : undefined, deprisa))
  }, [escena, instante, tiempo, lugar, epoca, deprisa])

  useEffect(() => {
    motor.current?.lanzar(actuacion?.sorpresa ?? null, actuacion?.alVer, actuacion?.alAcabar, actuacion?.forma)
  }, [escena, actuacion])

  const alPulsar = (e: MouseEvent) => {
    const caja = lienzo.current!.getBoundingClientRect()
    const pixel = factorDeEscala(window.devicePixelRatio || 1, marco.current!.clientWidth) / (window.devicePixelRatio || 1)
    const dentro = escena.esSecreto((e.clientX - caja.left) / pixel, (e.clientY - caja.top) / pixel, lienzo.current!.width)
    clics.current = dentro ? [...clics.current.filter((t) => e.timeStamp - t < TRES_CLICS), e.timeStamp] : []
    if (clics.current.length < 3) return
    clics.current = []
    alSecreto?.()
  }

  return (
    <div ref={marco} className="paisaje" role="img" aria-label={`Paisaje de ${escena.nombre}`} onClick={alPulsar}>
      <canvas ref={lienzo} />
    </div>
  )
}
