import { useState } from 'react'
import { mesCorto, mesYAno } from '../../reloj/textos'
import type { Balance, Mes } from '../cuentas'
import { mostrarEuros } from '../euros'
import { tx } from '../../idioma'

const PIXEL = 3
const decir = (b: Balance) => {
  const mes = mesYAno(`${b.mes}-01`)
  return b.ingresos || b.gastos ? tx.dinero.mesDicho(mes, mostrarEuros(b.ingresos), mostrarEuros(b.gastos)) : tx.dinero.mesVacio(mes)
}

/** Ingresos y gastos de cada mes, uno al lado del otro. Las barras crecen a saltos de un píxel de la escena. */
export function Barras6({ meses, alto, elegido, alElegir }: { meses: readonly Balance[]; alto: number; elegido: Mes; alElegir?: (mes: Mes) => void }) {
  const [mirado, setMirado] = useState<Balance | null>(null)
  const tope = Math.max(1, ...meses.flatMap((b) => [b.ingresos, b.gastos]))
  const altura = (n: number) => (n ? Math.max(PIXEL, Math.round((n / tope) * (alto / PIXEL)) * PIXEL) : 0)
  return (
    <figure className="barras6" onPointerLeave={() => setMirado(null)}>
      <div className="barras6-meses" style={{ gridTemplateColumns: `repeat(${meses.length}, 1fr)` }}>
        {meses.map((b) => {
          const dentro = (
            <>
              <span className="barras6-par" style={{ height: alto }}>
                <i className="ingresos" style={{ height: altura(b.ingresos) }} />
                <i className="gastos" style={{ height: altura(b.gastos) }} />
              </span>
              <span className="barras6-mes">{mesCorto(`${b.mes}-01`)}</span>
            </>
          )
          const comun = { 'data-elegido': b.mes === elegido, onPointerEnter: () => setMirado(b), 'aria-label': decir(b) }
          return alElegir
            ? <button key={b.mes} {...comun} aria-current={b.mes === elegido || undefined} onFocus={() => setMirado(b)} onBlur={() => setMirado(null)} onClick={() => alElegir(b.mes)}>{dentro}</button>
            : <div key={b.mes} {...comun} role="img">{dentro}</div>
        })}
      </div>
      <figcaption>{mirado ? <span className="leido">{decir(mirado)}</span> : <><i className="ingresos" />{tx.dinero.ingresos}<i className="gastos" />{tx.dinero.gastos}</>}</figcaption>
    </figure>
  )
}
