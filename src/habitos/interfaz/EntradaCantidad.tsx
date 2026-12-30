import { useLayoutEffect, useRef, useState } from 'react'
import { movimientoReducido } from '../../componentes/movimiento'
import { Icono } from '../../navegacion/Icono'
import { leerCantidad, paraEditar } from '../cantidades'
import { tx } from '../../idioma'

interface Props {
  etiqueta: string
  /** En centésimas, como todo. */
  valor: number
  paso: number
  /** Todavía sin apuntar: el campo sale en blanco y − apunta un cero. */
  vacio?: boolean
  deshabilitado?: boolean
  alCambiar: (valor: number) => void
}

/** − y + con el paso del hábito, y el número también se puede escribir. */
export function EntradaCantidad({ etiqueta, valor, paso, vacio = false, deshabilitado, alCambiar }: Props) {
  /** Solo mientras se escribe. */
  const [borrador, setBorrador] = useState<string | null>(null)
  // El número sube o baja con la cantidad. Seguido, el último manda.
  const campo = useRef<HTMLInputElement>(null)
  const antes = useRef(valor)
  useLayoutEffect(() => {
    if (antes.current === valor) return
    const lado = valor > antes.current ? 7 : -7
    antes.current = valor
    if (!movimientoReducido()) campo.current?.animate([{ transform: `translateY(${lado}px)`, opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 150, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' })
  }, [valor])
  const confirmar = () => {
    const leido = borrador === null ? null : leerCantidad(borrador)
    setBorrador(null)
    if (leido !== null && (vacio || leido !== valor)) alCambiar(leido)
  }
  return (
    <div className="cantidad" role="group" aria-label={etiqueta}>
      <button type="button" className="boton-icono" aria-label={tx.habitos.restar} disabled={deshabilitado || (valor <= 0 && !vacio)} onClick={() => alCambiar(Math.max(0, valor - paso))}>
        <Icono id="menos" />
      </button>
      <input
        ref={campo}
        inputMode="decimal"
        aria-label={etiqueta}
        disabled={deshabilitado}
        value={borrador ?? (vacio ? '' : paraEditar(valor))}
        placeholder={vacio ? '–' : undefined}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setBorrador(e.target.value)}
        onBlur={confirmar}
        onKeyDown={(e) => {
          if (e.key === 'Enter') confirmar()
        }}
      />
      <button type="button" className="boton-icono" aria-label={tx.habitos.sumar} disabled={deshabilitado} onClick={() => alCambiar(valor + paso)}>
        <Icono id="mas" />
      </button>
    </div>
  )
}
