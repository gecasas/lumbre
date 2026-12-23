import { useEffect, useRef } from 'react'
import { alturaSol, astroVisible, diaSolar, faseLunar } from './astros'
import type { Ambiente, Escena, Tiempo } from './escena'
import { luzPorAltura } from './luz'
import { crearMotor, type Motor } from './motor'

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

interface Props {
  escena: Escena
  ahora: Date
  tiempo: Tiempo
}

export function Paisaje({ escena, ahora, tiempo }: Props) {
  const marco = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const motor = useRef<Motor | null>(null)

  useEffect(() => {
    motor.current = crearMotor(lienzo.current!, marco.current!, escena)
    return () => motor.current?.destruir()
  }, [escena])

  const instante = ahora.getTime()
  useEffect(() => {
    motor.current?.ambiente(calcularAmbiente(new Date(instante), tiempo))
  }, [escena, instante, tiempo])

  return (
    <div ref={marco} className="paisaje" role="img" aria-label={`Paisaje de ${escena.nombre}`}>
      <canvas ref={lienzo} />
    </div>
  )
}
