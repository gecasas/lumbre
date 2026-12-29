import { trazar } from '../../navegacion/trazar'
import { useDensidad } from '../../paisaje/escala'
import { useEstilo } from '../../tema/estilo'
import { MODERNOS } from '../dibujosModernos'
import { PIXEL, TONOS, type Tono } from '../dibujosPixel'
import { ladoEntero } from '../medidas'
import { RAREZAS, type Rareza } from '../rareza'

type Tamano = keyof typeof PIXEL
const PIEZAS = Object.fromEntries((Object.keys(PIXEL) as Tamano[]).map((t) => [t, Object.fromEntries(RAREZAS.map((r) => [r,
  (Object.keys(TONOS) as Tono[]).map((tono) => [tono, trazar(PIXEL[t][r].map((f) => f.replace(/./g, (c) => (c === tono ? '#' : '.'))))] as const).filter(([, d]) => d),
]))])) as Record<Tamano, Record<Rareza, (readonly [Tono, string])[]>>

/** Solo adorna: la categoría se dice siempre con palabras al lado. Los colores están en `estilos/trofeos.css`. */
export function Trofeo({ rareza, lado }: { rareza: Rareza; /** En píxeles de CSS. */ lado: number }) {
  const estilo = useEstilo()
  const densidad = useDensidad()
  const comun = { className: 'trofeo', 'data-trofeo': rareza, 'aria-hidden': true } as const
  if (estilo !== 'pixel') {
    return (
      <svg {...comun} width={lado} height={lado} viewBox="0 0 48 48">
        {MODERNOS[estilo][rareza].filter((t) => !t.fino || lado >= 40).map((t, i) => <path key={i} d={t.d} className={t.w ? `raya-${t.c}` : `tono-${t.c}`} {...(t.w && { strokeWidth: lado >= 40 ? t.w : t.w * 1.25 })} />)}
      </svg>
    )
  }
  const tamano: Tamano = lado >= 80 ? 'grande' : 'pequeno'
  const pixeles = PIXEL[tamano][rareza].length
  const justo = ladoEntero(lado, pixeles, densidad)
  return (
    <svg {...comun} width={justo} height={justo} viewBox={`0 0 ${pixeles} ${pixeles}`} shapeRendering="crispEdges">
      {PIEZAS[tamano][rareza].map(([t, d]) => <path key={t} d={d} className={`tono-${TONOS[t]}`} />)}
    </svg>
  )
}
