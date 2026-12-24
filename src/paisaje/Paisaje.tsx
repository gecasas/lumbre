import { useEffect, useRef, type MouseEvent } from 'react'
import { alturaSol, astroVisible, diaSolar, faseLunar } from './astros'
import type { Ambiente, Escena, Tiempo } from './escena'
import { luzPorAltura } from './luz'
import { crearMotor, factorDeEscala, type Motor } from './motor'
import type { Sorpresa } from './sorpresa'

export function calcularAmbiente(ahora: Date, tiempo: Tiempo): Ambiente {
  const altura = alturaSol(ahora)
  const { mediodia } = diaSolar(ahora)
  return {
    luz: luzPorAltura(altura, ahora < mediodia),
    alturaSol: altura,
    astro: astroVisible(ahora),
    cenit: alturaSol(mediodia),
    faseLunar: faseLunar(ahora),
    hora: ahora.getHours(),
    tiempo,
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
  actuacion?: Actuacion | null
  /** Tres clics seguidos en el punto secreto de la escena. */
  alSecreto?: () => void
}

const TRES_CLICS = 1500

export function Paisaje({ escena, ahora, tiempo, actuacion = null, alSecreto }: Props) {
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
    motor.current?.ambiente(calcularAmbiente(new Date(instante), tiempo))
  }, [escena, instante, tiempo])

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
