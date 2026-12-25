import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { useEstilo, type IdEstilo } from '../../tema/estilo'
import { encendidos, trazarEscalera, type Traza } from '../escalera'
import type { Paso } from '../tipos'

/** Un «píxel» de la escalera, en la pantalla. */
const P = 3

export interface PropsPintor { traza: Traza; hechos: number; completa: boolean }
const PINTORES: Record<IdEstilo, (p: PropsPintor) => ReactNode> = { pixel: DePixel }

/** El camino de un objetivo: lo hecho, el paso que toca y lo que falta. Lo que cambia se mueve con transiciones. */
export function Escalera({ pasos }: { pasos: readonly Paso[] }) {
  const estilo = useEstilo()
  const total = pasos.length
  const hechos = pasos.filter((p) => p.hecho !== null).length
  const traza = useMemo(() => trazarEscalera(total), [total])
  const completa = total > 0 && hechos === total
  const [ancho, alto] = [traza.ancho * P, traza.alto * P]
  const Pintor = PINTORES[estilo]
  return (
    <svg className="escalera" data-largo={traza.largo} data-completa={completa} viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} role="img" aria-label={`${hechos} de ${total} pasos`}>
      <Pintor traza={traza} hechos={encendidos(total, hechos)} completa={completa} />
    </svg>
  )
}

/** Dónde está cada peldaño respecto a lo hecho. */
const estadoDe = (i: number, hechos: number) => (i < hechos ? 'hecho' : i === hechos ? 'siguiente' : 'falta')
const puesto = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })

function DePixel({ traza: t, hechos, completa }: PropsPintor) {
  const suelo = t.alto
  /** Un rectángulo en píxeles de la escalera, desde el suelo hacia arriba. */
  const r = (x: number, y: number, w: number, h: number, fill: string, key?: string) => <rect key={key} x={x * P} y={(suelo - y - h) * P} width={w * P} height={h * P} fill={fill} />
  const oscuro = 'color-mix(in srgb, var(--color) 45%, var(--fondo))'
  const toca = t.peldanos[hechos]
  return (
    <g shapeRendering="crispEdges">
      {t.peldanos.map((p, i) => (
        <g key={i} className="peldano" data-estado={estadoDe(i, hechos)} style={{ '--i': i } as CSSProperties}>
          {r(p.x, 0, p.ancho, p.alto, 'var(--fondo-2)')}
          {r(p.x, p.alto - 1, p.ancho, 1, i === hechos ? 'var(--texto)' : 'var(--linea)')}
          <g className="peldano-hecho">
            {r(p.x, 0, p.ancho, p.alto, oscuro)}
            {r(p.x, p.alto - 1, p.ancho, 1, 'var(--color)')}
            {/* Por dentro de lo ya subido se van encendiendo ventanas. */}
            {t.largo !== 'corto' && p.ancho > 2 && Array.from({ length: Math.floor((p.alto - 3) / 4) }, (_, k) => r(p.x + (p.ancho >> 1), 1 + k * 4, 1, 2, 'var(--color)', `v${k}`))}
          </g>
        </g>
      ))}
      {t.adornos.map((a) => (
        <g key={a.en} className="adorno" data-hecho={hechos >= a.en}>
          {r(a.x, a.alto, 1, t.largo === 'medio' ? 5 : 7, 'var(--texto-suave)')}
          {t.largo === 'medio' ? <g className="adorno-luz">{r(a.x - 1, a.alto + 5, 3, 3, hechos >= a.en ? 'var(--color)' : 'var(--linea)')}{r(a.x, a.alto + 8, 1, 1, 'var(--texto-suave)')}</g>
          : <g className="adorno-luz">{r(a.x - 4, a.alto + 4, 4, 3, hechos >= a.en ? 'var(--color)' : 'var(--linea)')}</g>}
        </g>
      ))}
      <g className="meta" data-hecho={completa}>
        {t.largo === 'largo' ? (
          <>
            {completa && <g className="meta-luz">{r(t.meta.x - 9, t.meta.alto + 11, 5, 1, 'var(--color)')}{r(t.meta.x + 5, t.meta.alto + 11, 5, 1, 'var(--color)')}{r(t.meta.x - 7, t.meta.alto + 13, 2, 1, 'var(--color)')}{r(t.meta.x + 6, t.meta.alto + 13, 2, 1, 'var(--color)')}{r(t.meta.x - 7, t.meta.alto + 9, 2, 1, 'var(--color)')}{r(t.meta.x + 6, t.meta.alto + 9, 2, 1, 'var(--color)')}</g>}
            {r(t.meta.x - 3, t.meta.alto, 7, 1, 'var(--texto-suave)')}{r(t.meta.x - 2, t.meta.alto + 1, 5, 4, 'var(--texto-suave)')}{r(t.meta.x - 1, t.meta.alto + 5, 3, 4, 'var(--texto-suave)')}
            {r(t.meta.x - 2, t.meta.alto + 3, 5, 1, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 1, t.meta.alto + 6, 3, 1, completa ? 'var(--color)' : 'var(--linea)')}
            {r(t.meta.x - 2, t.meta.alto + 9, 5, 1, 'var(--texto-suave)')}{r(t.meta.x - 1, t.meta.alto + 10, 3, 3, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 1, t.meta.alto + 13, 3, 1, 'var(--texto-suave)')}{r(t.meta.x, t.meta.alto + 14, 1, 1, 'var(--texto-suave)')}
          </>
        ) : (
          <>
            {r(t.meta.x + 2, t.meta.alto, 1, t.largo === 'medio' ? 10 : 8, 'var(--texto-suave)')}
            <g className="meta-tela">
              {r(t.meta.x - 2, t.meta.alto + (t.largo === 'medio' ? 6 : 4), 4, 4, completa ? 'var(--color)' : 'var(--linea)')}
              {r(t.meta.x - 3, t.meta.alto + (t.largo === 'medio' ? 6 : 4), 1, 1, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 3, t.meta.alto + (t.largo === 'medio' ? 9 : 7), 1, 1, completa ? 'var(--color)' : 'var(--linea)')}
            </g>
          </>
        )}
      </g>
      {/* La flecha salta al peldaño que toca. En el último no cabe con la meta: ya se señala sola. */}
      {toca && hechos < t.peldanos.length - 1 && (
        <g className="peldano-aqui" style={puesto((toca.x + (toca.ancho >> 1) - 1) * P, (suelo - toca.alto - 4) * P)}>
          <g><path d="M0 0h9v3h-3v3h-3v-3h-3z" fill="var(--texto)" /></g>
        </g>
      )}
    </g>
  )
}
