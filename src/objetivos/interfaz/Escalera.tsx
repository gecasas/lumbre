import type { Paso } from '../tipos'

const [ANCHO, ALTO, P] = [144, 45, 3]
/** Más peldaños que estos no se distinguen: se agrupan. */
const MAXIMO = 15

/** Una escalera con una bandera arriba: un peldaño por paso, y los hechos en color. */
export function Escalera({ pasos }: { pasos: readonly Paso[] }) {
  const n = Math.min(MAXIMO, Math.max(1, pasos.length))
  const hechos = pasos.filter((p) => p.hecho !== null).length
  // Agrupada, el último peldaño solo se enciende con todo hecho.
  const encendidos = pasos.length > MAXIMO ? Math.floor((hechos / pasos.length) * MAXIMO) : hechos
  const paso = Math.floor(ANCHO / n / P) * P
  const subida = Math.max(P, Math.floor(ALTO / n / P) * P)
  const [ancho, alto] = [paso * n, subida * n + 24]
  const completa = pasos.length > 0 && hechos === pasos.length
  return (
    <svg className="escalera" viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} shapeRendering="crispEdges" role="img" aria-label={`${hechos} de ${pasos.length} pasos`}>
      {Array.from({ length: n }, (_, i) => {
        const h = subida * (i + 1)
        const hecho = i < encendidos
        return (
          <g key={i}>
            <rect x={i * paso} y={alto - h} width={paso} height={h} fill={hecho ? 'color-mix(in srgb, var(--color) 45%, var(--fondo))' : 'var(--fondo-2)'} />
            <rect x={i * paso} y={alto - h} width={paso} height={P} fill={hecho ? 'var(--color)' : 'var(--linea)'} />
          </g>
        )
      })}
      <path d={`M${ancho - 15} 0h3v24h-3z`} fill="var(--texto-suave)" />
      <path d={`M${ancho - 18} 0h-12v3h-3v3h3v3h12z`} transform="translate(3 0)" fill={completa ? 'var(--color)' : 'var(--linea)'} />
    </svg>
  )
}
