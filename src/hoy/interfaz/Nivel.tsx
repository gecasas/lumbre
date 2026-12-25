/** Las caras del ánimo y las pilas de la energía, dibujadas según el estilo. Los gestos están en el CSS de cada uno. */
import type { CSSProperties } from 'react'
import { useEstilo } from '../../tema/estilo'
import type { Nivel } from '../tipos'
import { CARA, cargaEn, PILA } from './dibujos'

const NIVELES = [1, 2, 3, 4, 5] as const
/** Lo que tarda cada carga en ponerse o quitarse, una detrás de otra. */
const CADA = 55

export function Cara({ nivel }: { nivel: Nivel }) {
  const estilo = useEstilo()
  if (estilo === 'pixel')
    return (
      <svg className="cara" viewBox="0 0 12 12" width="36" height="36" shapeRendering="crispEdges" aria-hidden="true">
        <path d={CARA.cabeza} fill="currentColor" />
        <path className="cara-ojos" d={CARA.ojos} />
        <path className="cara-boca" d={CARA.bocas[nivel - 1]} />
      </svg>
    )
  return null
}

/** `antes` es lo que había: la elegida se llena o se vacía desde ahí. Sin nada, desde cero. */
export function Pila({ nivel, antes }: { nivel: Nivel; antes: number }) {
  const estilo = useEstilo()
  const carga = (k: number) => {
    const sube = k <= nivel && k > antes
    const baja = k > nivel && k <= antes
    return { className: 'carga', 'data-llena': k <= nivel, 'data-va': sube ? 'entra' : baja ? 'sale' : undefined, style: { '--espera': `${sube ? (k - antes - 1) * CADA : baja ? (antes - k) * CADA : 0}ms` } as CSSProperties }
  }
  if (estilo === 'pixel')
    return (
      <svg className="pila" viewBox="0 0 12 12" width="36" height="36" shapeRendering="crispEdges" aria-hidden="true">
        <path d={PILA} fill="currentColor" />
        {NIVELES.map((k) => <rect key={k} {...carga(k)} x="4" y={cargaEn(k)} width="4" height="1" fill="currentColor" />)}
      </svg>
    )
  return null
}
