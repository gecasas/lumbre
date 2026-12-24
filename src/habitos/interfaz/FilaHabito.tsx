import { memo, useMemo, type CSSProperties, type ReactNode } from 'react'
import type { Tienda } from '../../estado/tienda'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { plural } from '../../reloj/textos'
import { verHabito, type Vista } from '../ayer'
import { mostrar } from '../cantidades'
import { colorCss } from '../colores'
import { configVigente } from '../cambios'
import { sePuedeMarcar } from '../racha'
import { UNO, type Habito, type Pausa } from '../tipos'
import { EntradaCantidad } from './EntradaCantidad'
import { RachaConFuego } from './RachaConFuego'

interface Props {
  habito: Habito
  pausas: readonly Pausa[]
  dia: Fecha
  hoy: Fecha
  tienda: Tienda
}

function detalle(h: Habito, { situacion: s, fuego }: Vista, esHoy: boolean, margen: number): ReactNode {
  if (s.aviso) return <span className="fila-riesgo"><Icono id="aviso" />Hoy toca o pierdes la racha</span>
  if (fuego.pendienteDeAyer) return 'Pendiente de ayer'
  if (h.tipo === 'dejar') return s.estado === 'fallo' ? (esHoy ? 'Hoy has caído' : 'Ese día caíste') : null
  if (esHoy && s.estado === 'pendiente' && s.racha > 0 && s.fallos > 0) return `Te queda ${plural(margen - s.fallos, 'día', 'días')} de margen`
  return null
}

/** Memorizada: al marcar un hábito solo se recalcula y se repinta el suyo. */
export const FilaHabito = memo(function FilaHabito({ habito: h, pausas, dia, hoy, tienda }: Props) {
  const vista = useMemo(() => verHabito(h, pausas, dia, hoy), [h, pausas, dia, hoy])
  const { situacion, fuego } = vista
  const config = configVigente(h, dia)
  const valor = h.registros.get(dia) ?? 0
  const libre = sePuedeMarcar(situacion)
  const hecho = situacion.estado === 'hecho'
  const poner = (v: number) => tienda.marcar(h.id, dia, v)
  const nota = detalle(h, vista, dia === hoy, config.margen)
  const estilo = { '--color': colorCss(h.color), '--lleno': Math.min(1, valor / config.meta) } as CSSProperties
  const contable = h.tipo === 'contador' || h.tipo === 'cantidad'

  return (
    <li className={situacion.aviso ? 'fila fila-en-riesgo' : 'fila'} style={estilo}>
      {h.tipo === 'si_no' ? (
        <button className="fila-marca" aria-pressed={hecho} disabled={!libre} onClick={() => poner(hecho ? 0 : UNO)}>
          <span className="casilla" data-hecho={hecho}>{hecho && <Icono id="hecho" />}</span>
          <span className="fila-texto">
            <span className="fila-nombre">{h.nombre}</span>
            {nota && <span className="fila-nota">{nota}</span>}
          </span>
        </button>
      ) : (
        <div className="fila-marca" data-libre={libre}>
          <span className="casilla" data-hecho={hecho}>
            {contable && !hecho && <span className="casilla-nivel" />}
            {hecho ? <Icono id="hecho" /> : h.tipo === 'dejar' && situacion.estado === 'fallo' ? <Icono id="cerrar" /> : null}
          </span>
          <span className="fila-texto">
            <span className="fila-nombre">{h.nombre}</span>
            {contable && <span className="fila-nota">Meta: {mostrar(config.meta)} {h.unidad}</span>}
            {nota && <span className="fila-nota">{nota}</span>}
          </span>
        </div>
      )}
      {contable && <EntradaCantidad etiqueta={h.nombre} valor={valor} paso={h.paso} deshabilitado={!libre} alCambiar={poner} />}
      {h.tipo === 'dejar' && libre && (
        <button className={valor ? 'boton' : 'boton boton-suave'} onClick={() => poner(valor ? 0 : UNO)}>{valor ? <><Icono id="deshacer" />Deshacer</> : 'He caído'}</button>
      )}
      <RachaConFuego fuego={fuego} habito={h} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} />
    </li>
  )
})
