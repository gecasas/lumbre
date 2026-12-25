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
  return (
    <svg className="cara" viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
      {estilo === 'tactil' ? <rect className="cara-cabeza" x="1.5" y="1.5" width="21" height="21" rx="7.5" /> : estilo === 'limpio' ? <circle className="cara-cabeza" cx="12" cy="12" r="10.2" /> : <path className="cara-cabeza" d={ARO} />}
      <g className="cara-ojos">{OJOS[estilo].map((d) => <path key={d} d={d} />)}</g>
      <path className="cara-boca" d={BOCAS[estilo][nivel - 1]} />
    </svg>
  )
}

/** Un aro de pincel: grueso a un lado, fino al otro, y sin cerrar del todo. */
const ARO = 'M15 1.6C8.5 -.2 1.6 4.6 1.5 12c0 6.3 4.8 10.7 10.6 10.6 6.2-.1 10.6-4.9 10.5-10.8C22.5 7.5 20 4 16.6 2.5l-.3.6c3 1.7 5 4.9 5 8.8 0 5.3-3.8 9.3-9.1 9.4C7.4 21.4 4 17.3 4.1 12 4.2 6.3 9 1.9 14.9 2.3z'
const BOCAS = {
  limpio: ['M8 17q4-4.5 8 0', 'M8.5 16.3q3.5-2.2 7 0', 'M8.5 15.6h7', 'M8 14.7q4 3.6 8 0', 'M7.3 13.8h9.4q-.7 5-4.7 5t-4.7-5z'],
  editorial: ['M7 18.2c2.2-4.8 7.5-5 10-.2-3-2.7-7-2.7-10 .2z', 'M7.8 17c2.5-2.8 6-2.8 8.5-.3-2.8-1.3-5.5-1.2-8.5.3z', 'M7.3 15.3c3-.7 6.3-.7 9.5 0-3 .9-6.4 1-9.5 0z', 'M7 14.3c2.5 4.6 7.3 4.6 10 0-2.8 2.6-7 2.7-10 0z', 'M6.3 13.2c3.8 1 7.6 1 11.5 0-.9 8-10.4 8.2-11.5 0z'],
  tactil: ['M8 17.5q4-4.5 8 0', 'M8.5 16.7q3.5-2 7 0', 'M8.5 16h7', 'M8 14.8q4 4 8 0', 'M7.5 14h9q-.6 5-4.5 5t-4.5-5z'],
} as const
const OJOS = {
  limpio: ['M8.9 9.2v1.3', 'M15.1 9.2v1.3'],
  editorial: ['M8.2 7.3c1.3.2 1.5 3.5.3 4.3-1.2-.8-1.3-3.6-.3-4.3z', 'M15.2 7.3c1.3.2 1.5 3.5.3 4.3-1.2-.8-1.3-3.6-.3-4.3z'],
  tactil: ['M8.5 8.5v2', 'M15.5 8.5v2'],
} as const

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
  // En Limpio y en Táctil las cinco son una sola batería: cada botón es un tramo, y se encienden todos hasta el elegido.
  if (estilo === 'editorial')
    return (
      <svg className="pila" viewBox="0 0 24 24" width="40" height="40" aria-hidden="true">
        <path d="M5.5 4.8h13l.4 17.2H5.2zM6.6 5.7L6.3 20.9h11.5l-.4-15.2zM9.5 1.8l5.2.1v2H9.4z" fill="currentColor" fillRule="evenodd" />
        {NIVELES.map((k) => <path key={k} {...carga(k)} d={`M7.4 ${20.5 - k * 2.7}l9.2-1 .1 1.7-9.2 1z`} fill="currentColor" />)}
      </svg>
    )
  return <span className="tramo"><span className="tramo-lleno" /></span>
}
