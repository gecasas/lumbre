import { useState } from 'react'
import type { Fecha } from '../../reloj/fechas'
import { tx } from '../../idioma'

export interface Barra {
  dia: Fecha
  /** `null`: nada apuntado. */
  valor: number | null
  /** Meta de ese día; sin ella, la barra va siempre llena de color. */
  meta?: number
  pausa?: boolean
  /** Lo que se lee al pasar el ratón. */
  texto: string
}

const [PASO, ANCHO, ALTO, PIXEL] = [24, 18, 72, 3]
const aPixel = (n: number) => Math.round(n / PIXEL) * PIXEL

/** Las barras crecen a saltos de un píxel de la escena. Las que no llegan a la meta van más apagadas. */
export function Barras14({ barras, etiqueta, alMirar }: { barras: readonly Barra[]; etiqueta: string; alMirar: (texto: string | null) => void }) {
  const [mirada, setMirada] = useState<number | null>(null)
  const tope = Math.max(1, ...barras.map((b) => Math.max(b.valor ?? 0, b.meta ?? 0)))
  const y = (v: number) => ALTO - aPixel((v / tope) * (ALTO - PIXEL))
  const meta = barras.at(-1)?.meta
  const ancho = barras.length * PASO - (PASO - ANCHO)
  const mirar = (i: number | null) => {
    setMirada(i)
    alMirar(i === null ? null : barras[i]!.texto)
  }
  return (
      <svg className="barras" onPointerLeave={() => mirar(null)} viewBox={`0 0 ${ancho} ${ALTO + PIXEL}`} width={ancho} height={ALTO + PIXEL} shapeRendering="crispEdges" role="img" aria-label={tx.hoy.catorceDe(etiqueta, barras.map((b) => b.texto).join('. '))}>
        {barras.map((b, i) => {
          const alto = b.valor === null ? 0 : Math.max(PIXEL, ALTO - y(b.valor))
          return (
            <g key={b.dia} onPointerEnter={() => mirar(i)}>
              <rect x={i * PASO - PIXEL} width={PASO} height={ALTO + PIXEL} fill={mirada === i ? 'var(--texto)' : 'transparent'} fillOpacity="0.12" />
              {b.pausa ? <rect x={i * PASO} y={ALTO - 6} width={ANCHO} height="6" fill="var(--pausa)" fillOpacity="0.6" />
              : <rect x={i * PASO} y={ALTO - alto} width={ANCHO} height={alto} fill={b.meta !== undefined && (b.valor ?? 0) < b.meta ? 'color-mix(in srgb, var(--color) 50%, var(--fondo))' : 'var(--color)'} />}
            </g>
          )
        })}
        <rect y={ALTO} width={ancho} height={PIXEL} fill="var(--linea)" />
        {meta !== undefined && <path d={Array.from({ length: Math.ceil(ancho / 12) }, (_, i) => `M${i * 12} ${y(meta)}h6v3h-6z`).join('')} fill="var(--texto)" fillOpacity="0.55" pointerEvents="none" />}
      </svg>
  )
}
