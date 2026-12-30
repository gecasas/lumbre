import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { DISENO } from '../../diseno'
import { mostrar } from '../../habitos/cantidades'
import { colorCss } from '../../habitos/colores'
import { colocarNombres, curvo, enEje, petalo, recto, vertices } from '../radar'
import type { Eje } from '../rueda'
import { tx } from '../../idioma'

const [ANCHO, RADIO, ALTO_RENGLON] = [600, 144, 18]
const LADO = ANCHO / 2 - RADIO - 18
const ANILLOS = [0.25, 0.5, 0.75, 1]
export const porciento = (v: number) => tx.comun.porCien(mostrar(Math.round(v * 100) * 100))

let pluma: CanvasRenderingContext2D | null | undefined
/** Lo que ocupa un texto con la letra normal, con un poco de margen. */
function medir(texto: string): number {
  pluma ??= document.createElement('canvas').getContext('2d')
  if (!pluma) return texto.length * 8
  pluma.font = `15px ${getComputedStyle(document.documentElement).getPropertyValue('--fuente-texto')}`
  return pluma.measureText(texto).width * 1.02
}

type EjeConNota = Eje & { valor: number }

export function Rueda({ ejes, estilo = DISENO.rueda }: { ejes: readonly EjeConNota[]; estilo?: typeof DISENO.rueda }) {
  // Hasta que carga la fuente, las medidas serían de otra.
  const [conFuente, setConFuente] = useState(() => document.fonts.status === 'loaded')
  useEffect(() => {
    let vivo = true
    void document.fonts.ready.then(() => vivo && setConFuente(true))
    return () => void (vivo = false)
  }, [])
  const nombres = useMemo(() => {
    void conFuente
    return colocarNombres(ejes.map((e) => e.nombre), RADIO, LADO, ALTO_RENGLON, medir)
  }, [ejes, conFuente])
  const puntos = vertices(ejes.map((e) => e.valor), RADIO)
  const arriba = Math.min(-RADIO, ...nombres.map((n) => n.y)) - 6
  const abajo = Math.max(RADIO, ...nombres.map((n) => n.y + n.renglones.length * ALTO_RENGLON)) + 6
  const n = ejes.length
  return (
    <svg
      className="rueda-figura" data-rueda={estilo} viewBox={`${-ANCHO / 2} ${arriba} ${ANCHO} ${abajo - arriba}`} width={ANCHO} height={abajo - arriba}
      role="img" aria-label={tx.rueda.dicha(ejes.map((e) => `${e.nombre}, ${porciento(e.valor)}`).join('; '))}
    >
      <g className="rueda-guias">
        {ANILLOS.map((parte) => (estilo === 'telarana' ? <path key={parte} d={recto(ejes.map((_, i) => enEje(i, n, RADIO * parte)))} /> : <circle key={parte} r={RADIO * parte} />))}
        {estilo !== 'petalos' && ejes.map((e, i) => <line key={e.id} x2={enEje(i, n, RADIO)[0]} y2={enEje(i, n, RADIO)[1]} />)}
      </g>
      {estilo === 'petalos' ? (
        ejes.map((e, i) => <path key={e.id} className="rueda-petalo" style={{ '--color': colorCss(e.color) } as CSSProperties} d={petalo(i, n, RADIO * Math.max(e.valor, 0.04))} />)
      ) : (
        <>
          <path className="rueda-forma" d={estilo === 'curva' ? curvo(puntos) : recto(puntos)} />
          {puntos.map(([x, y], i) => <circle key={ejes[i]!.id} className="rueda-punto" cx={x} cy={y} r="4.5" fill={colorCss(ejes[i]!.color)} />)}
        </>
      )}
      {nombres.map((e, i) => (
        <text key={ejes[i]!.id} textAnchor={e.ancla} aria-hidden="true">
          {e.renglones.map((r, k) => <tspan key={k} x={e.x} y={e.y + k * ALTO_RENGLON + 14}>{r}</tspan>)}
        </text>
      ))}
    </svg>
  )
}
