import { memo, type CSSProperties } from 'react'
import { useEstilo } from '../../tema/estilo'
import { DIBUJOS_FECHA, LETRAS, type Dibujo } from '../dibujos'

const trazados = new Map<Dibujo, [letra: string, d: string][]>()
/** Un trazo por color, juntando los píxeles seguidos de cada fila. */
function pixelesDe(id: Dibujo): [string, string][] {
  const hecho = trazados.get(id)
  if (hecho) return hecho
  const porLetra = new Map<string, string>()
  DIBUJOS_FECHA[id].pixeles.trim().split('\n').forEach((fila, y) => {
    for (const m of fila.matchAll(/([^.])\1*/g)) porLetra.set(m[1]!, `${porLetra.get(m[1]!) ?? ''}M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)
  })
  const lista = [...porLetra]
  trazados.set(id, lista)
  return lista
}
const cuanto = (d: string) => [...d.matchAll(/h(\d+)/g)].reduce((a, m) => a + Number(m[1]), 0)

/** El dibujo de una fecha. Con `tinta`, de un solo color, el del texto de alrededor: para ponerlo sobre cualquier fondo. */
export const Adorno = memo(function Adorno({ dibujo, tinta = false }: { dibujo: Dibujo; tinta?: boolean }) {
  const estilo = useEstilo()
  const { color, detalle, trazos } = DIBUJOS_FECHA[dibujo]
  if (estilo === 'pixel') {
    const partes = pixelesDe(dibujo)
    // De un solo color, lo que más ocupa va lleno y lo demás, más suave.
    const fuerte = partes.reduce((a, p) => (cuanto(p[1]) > cuanto(a[1]) ? p : a))
    return (
      <svg className="fecha-dibujo" viewBox="0 0 12 12" width="24" height="24" shapeRendering="crispEdges" aria-hidden="true">
        {partes.map(([letra, d]) => <path key={letra} d={d} fill={tinta ? 'currentColor' : LETRAS[letra]} opacity={tinta && letra !== fuerte[0] ? 0.6 : undefined} />)}
      </svg>
    )
  }
  const de = (c: string) => (c === 'papel' ? 'var(--papel)' : `var(--h-${c})`)
  return (
    <svg className="fecha-dibujo" data-tinta={tinta} viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" style={(tinta ? undefined : { '--color': de(color), '--detalle': de(estilo === 'limpio' && detalle === 'papel' ? color : detalle) }) as CSSProperties | undefined}>
      <path className="fecha-cuerpo" d={trazos.a} />
      {trazos.b && <path className="fecha-detalle" d={trazos.b} />}
      {trazos.c && <path className="fecha-aparte" d={trazos.c} />}
      {trazos.l && <path className="fecha-linea" d={trazos.l} />}
    </svg>
  )
})
