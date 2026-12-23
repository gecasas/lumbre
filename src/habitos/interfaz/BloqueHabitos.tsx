import { useMemo } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { Fuego } from '../../fuego/Fuego'
import { claveBloque, visible } from '../../hoy/bloques'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { ayerSinMarcar } from '../ayer'
import { pausasDe, terminarPausas } from '../pausas'
import { evaluar, sePuedeMarcar } from '../racha'
import { FilaHabito } from './FilaHabito'
import { FranjaAyer } from './FranjaAyer'
import { motivo, periodo } from './textosPausa'

export function BloqueHabitos({ dia }: { dia: Fecha }) {
  const { tienda, habitos, pausas, ajustes, hoy, abrir } = useApp()
  // Los que son tarjeta se ven allí. Si las tarjetas están ocultas vuelven a la lista: no se puede perder de vista una racha.
  const hayTarjetas = visible(ajustes, claveBloque('tarjetas'))
  const deLista = useMemo(() => habitos.filter((h) => !h.enTarjeta || !hayTarjetas), [habitos, hayTarjetas])
  const situaciones = useMemo(() => deLista.map((h) => ({ h, s: evaluar(h, pausas, dia, hoy) })), [deLista, pausas, dia, hoy])
  const visibles = situaciones.filter(({ s }) => s.enHoy)
  const hacer = visibles.filter(({ h }) => h.tipo !== 'dejar')
  const dejar = visibles.filter(({ h }) => h.tipo === 'dejar')
  const hechos = hacer.filter(({ s }) => s.estado === 'hecho').length
  const deAyer = dia === hoy ? habitos.filter((h) => ayerSinMarcar(h, pausas, hoy)) : []
  const fila = ({ h }: (typeof visibles)[number]) => <FilaHabito key={h.id} habito={h} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} />

  if (!habitos.length)
    return <SinHabitos />

  return (
    <section className="bloque" aria-label="Hábitos">
      <header className="bloque-titulo">
        <h2>Hábitos</h2>
        {hacer.some(({ s }) => sePuedeMarcar(s)) && <span className="suave">{hechos} de {hacer.length}</span>}
        <span className="bloque-acciones">
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'pausas' })}><Icono id="pausa" />Pausas</button>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'habito' })}><Icono id="mas" />Añadir</button>
        </span>
      </header>
      <FranjaPausa dia={dia} />
      {deAyer.length > 0 && <FranjaAyer habitos={deAyer} hoy={hoy} tienda={tienda} />}
      {dia > hoy && hacer.length > 0 && <p className="suave">Los hábitos se marcan cuando llegue el día.</p>}
      {hacer.length > 0 ? <ul className="filas">{hacer.map(fila)}</ul> : <p className="suave">{deLista.some((h) => h.configs.at(-1)!.activo) ? 'Ningún hábito toca este día.' : 'Tus hábitos están abajo, en Seguimiento.'}</p>}
      {dejar.length > 0 && (
        <>
          <h3 className="subtitulo">Lo que estás dejando</h3>
          <ul className="filas">{dejar.map(fila)}</ul>
        </>
      )}
    </section>
  )
}

/** Una hoguera preparada, esperando a que alguien la encienda. */
export function SinHabitos() {
  const { abrir } = useApp()
  return (
    <section className="vacio-habitos">
      <Fuego nivel={5} modo="apagado" aumento={2} />
      <h2>La hoguera está lista</h2>
      <p className="suave">Crea tu primer hábito. Al cumplirlo se enciende, y crece con cada día de racha.</p>
      <button className="boton boton-principal" onClick={() => abrir({ cual: 'habito' })}><Icono id="mas" />Nuevo hábito</button>
    </section>
  )
}

function FranjaPausa({ dia }: { dia: Fecha }) {
  const { tienda, pausas, hoy } = useApp()
  const { ocupado, error, ejecutar } = useAccion()
  const activas = pausasDe(pausas, dia)
  if (!activas.length) return null
  return (
    <section className="franja franja-pausa" aria-label="Pausa">
      <Icono id="pausa" />
      <p>
        <strong>En pausa. {activas.map((p) => `${motivo(p)}, ${periodo(p)}`).join(' · ')}</strong>
        <span className="suave">Las rachas ni avanzan ni se pierden.</span>
        {error && <span role="alert" className="error">{error}</span>}
      </p>
      {dia === hoy && (
        <button className="boton" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.cambiarPausas(terminarPausas(pausas, hoy))))}>
          Terminar pausa
        </button>
      )}
    </section>
  )
}
