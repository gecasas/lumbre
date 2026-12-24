import { DISENO } from '../diseno'
import { COLORES_LOGO, LOGOS } from './logos'
import { trazar } from './trazar'

/** Un trazo por color. */
const capas = (dibujo: string) => {
  const filas = dibujo.trim().split('\n')
  return Object.entries(COLORES_LOGO).map(([letra, color]) => [color, trazar(filas.map((f) => f.replaceAll(new RegExp(`[^${letra}]`, 'g'), '.').replaceAll(letra, '#')))] as const).filter(([, d]) => d)
}

export function Logo({ cual = DISENO.logo }: { cual?: keyof typeof LOGOS }) {
  return (
    <svg className="logo" viewBox="0 0 16 16" width="32" height="32" shapeRendering="crispEdges" aria-hidden="true">
      {capas(LOGOS[cual]).map(([color, d]) => <path key={color} d={d} fill={color} />)}
    </svg>
  )
}
