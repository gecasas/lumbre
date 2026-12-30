import { memo, useMemo, type CSSProperties, type ReactNode } from 'react'
import { BotonMantener } from '../../componentes/BotonMantener'
import { Casilla } from '../../componentes/Casilla'
import { MANTENER } from '../../componentes/mantener'
import type { Tienda } from '../../estado/tienda'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { verHabito, type Vista } from '../ayer'
import { mostrar } from '../cantidades'
import { colorCss } from '../colores'
import { configVigente } from '../cambios'
import { sePuedeMarcar } from '../racha'
import { UNO, type Habito, type Pausa } from '../tipos'
import { EntradaCantidad } from './EntradaCantidad'
import { RachaConFuego } from './RachaConFuego'
import { tx } from '../../idioma'

interface Props {
  habito: Habito
  pausas: readonly Pausa[]
  dia: Fecha
  hoy: Fecha
  tienda: Tienda
}

function detalle(h: Habito, { situacion: s, fuego }: Vista, esHoy: boolean, margen: number): ReactNode {
  if (s.enPausa && h.tipo !== 'dejar') return <span className="en-pausa"><Icono id="pausa" />{fuego.pendienteDeAyer ? tx.pausas.pendienteAyer : tx.pausas.enPausa}</span>
  if (s.aviso) return <span className="fila-riesgo"><Icono id="aviso" />{tx.habitos.hoyToca}</span>
  if (fuego.pendienteDeAyer) return tx.habitos.pendienteAyer
  if (h.tipo === 'dejar') return s.estado === 'fallo' ? (esHoy ? tx.habitos.hasCaido : tx.habitos.caiste) : null
  if (esHoy && s.estado === 'pendiente' && s.racha > 0 && s.fallos > 0) return tx.habitos.teQueda(margen - s.fallos)
  return null
}

/** Memorizada: al marcar un hábito solo se recalcula y se repinta el suyo. */
export const FilaHabito = memo(function FilaHabito({ habito: h, pausas, dia, hoy, tienda }: Props) {
  const vista = useMemo(() => verHabito(h, pausas, dia, hoy), [h, pausas, dia, hoy])
  const { situacion, fuego } = vista
  const config = configVigente(h, dia)
  const valor = h.registros.get(dia) ?? 0
  const libre = sePuedeMarcar(situacion, h.tipo)
  const hecho = situacion.estado === 'hecho'
  const poner = (v: number) => tienda.marcar(h.id, dia, v)
  const nota = detalle(h, vista, dia === hoy, config.margen)
  const estilo = { '--color': colorCss(h.color) } as CSSProperties
  const contable = h.tipo === 'contador' || h.tipo === 'cantidad'

  return (
    <li className={situacion.aviso ? 'fila fila-en-riesgo' : 'fila'} data-pausado={(situacion.enPausa && h.tipo !== 'dejar') || undefined} style={estilo}>
      {h.tipo === 'si_no' ? (
        <button className="fila-marca" aria-pressed={hecho} disabled={!libre} onClick={() => poner(hecho ? 0 : UNO)}>
          <Casilla key={dia} hecho={hecho} />
          <span className="fila-texto">
            <span className="fila-nombre">{h.nombre}</span>
            {nota && <span className="fila-nota">{nota}</span>}
          </span>
        </button>
      ) : (
        <div className="fila-marca" data-libre={libre}>
          <Casilla key={dia} hecho={hecho} caido={h.tipo === 'dejar' && situacion.estado === 'fallo'} {...(contable && { lleno: Math.min(1, valor / config.meta) })} />
          <span className="fila-texto">
            <span className="fila-nombre">{h.nombre}</span>
            {contable && <span className="fila-nota">{tx.habitos.meta(`${mostrar(config.meta)} ${h.unidad}`)}</span>}
            {nota && <span className="fila-nota">{nota}</span>}
          </span>
        </div>
      )}
      {contable && <EntradaCantidad etiqueta={h.nombre} valor={valor} paso={h.paso} deshabilitado={!libre} alCambiar={poner} />}
      {h.tipo === 'dejar' && libre && (
        <BotonMantener className={valor ? 'boton' : 'boton boton-suave'} tono="caida" dura={valor ? null : MANTENER.caida} alLlenar={() => poner(UNO)} alPulsar={() => poner(0)}>
          {valor ? <><Icono id="deshacer" />{tx.componentes.deshacer}</> : tx.habitos.heCaido}
        </BotonMantener>
      )}
      <RachaConFuego fuego={fuego} habito={h} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} />
    </li>
  )
})
