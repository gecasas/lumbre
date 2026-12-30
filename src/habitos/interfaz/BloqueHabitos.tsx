import { useMemo } from 'react'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { Fuego } from '../../fuego/Fuego'
import { claveBloque, visible } from '../../hoy/bloques'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { ayerSinMarcar } from '../ayer'
import { pausasDe, terminarPausas } from '../pausas'
import { contarDia, evaluar } from '../racha'
import { FilaHabito } from './FilaHabito'
import { FranjaAyer } from './FranjaAyer'
import { motivo, periodo } from './textosPausa'
import { tx } from '../../idioma'

export function BloqueHabitos({ dia }: { dia: Fecha }) {
  const { tienda, habitos, pausas, ajustes, hoy, abrir } = useApp()
  // Los que son tarjeta se ven allí. Si las tarjetas están ocultas vuelven a la lista: no se puede perder de vista una racha.
  const hayTarjetas = visible(ajustes, claveBloque('tarjetas'))
  const deLista = useMemo(() => habitos.filter((h) => !h.enTarjeta || !hayTarjetas), [habitos, hayTarjetas])
  const situaciones = useMemo(() => deLista.map((h) => ({ h, s: evaluar(h, pausas, dia, hoy) })), [deLista, pausas, dia, hoy])
  const visibles = situaciones.filter(({ s }) => s.enHoy)
  const hacer = visibles.filter(({ h }) => h.tipo !== 'dejar')
  const dejar = visibles.filter(({ h }) => h.tipo === 'dejar')
  const { hechos, cuentan } = contarDia(hacer.map(({ s }) => s))
  const deAyer = dia === hoy ? habitos.filter((h) => ayerSinMarcar(h, pausas, hoy)) : []
  const fila = ({ h }: (typeof visibles)[number]) => <FilaHabito key={h.id} habito={h} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} />

  if (!habitos.length)
    return <SinHabitos />

  return (
    <section className="bloque" data-bloque="habitos" aria-label={tx.secciones.habitos}>
      <header className="bloque-titulo">
        <h2>{tx.secciones.habitos}</h2>
        {dia <= hoy && cuentan > 0 && <span className="suave">{tx.habitos.hechosDe(hechos, cuentan)}</span>}
        <span className="bloque-acciones">
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'pausas' })}><Icono id="pausa" />{tx.pausas.titulo}</button>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'habito' })}><Icono id="mas" />{tx.comun.anadir}</button>
        </span>
      </header>
      <FranjaPausa dia={dia} />
      {deAyer.length > 0 && <FranjaAyer habitos={deAyer} hoy={hoy} tienda={tienda} />}
      {dia > hoy && hacer.length > 0 && <p className="suave">{tx.habitos.cuandoLlegue}</p>}
      {hacer.length > 0 ? <ul className="filas">{hacer.map(fila)}</ul> : <p className="suave">{deLista.some((h) => h.configs.at(-1)!.activo) ? tx.habitos.ningunoToca : tx.habitos.estanAbajo}</p>}
      {dejar.length > 0 && (
        <>
          <h3 className="subtitulo">{tx.habitos.dejando}</h3>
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
      <h2>{tx.habitos.hogueraLista}</h2>
      <p className="suave">{tx.habitos.creaElPrimero}</p>
      <button className="boton boton-principal" onClick={() => abrir({ cual: 'habito' })}><Icono id="mas" />{tx.habitos.nuevo}</button>
    </section>
  )
}

function FranjaPausa({ dia }: { dia: Fecha }) {
  const { tienda, pausas, hoy } = useApp()
  const { ocupado, error, ejecutar } = useAccion()
  const activas = pausasDe(pausas, dia)
  if (!activas.length) return null
  return (
    <section className="franja franja-pausa" aria-label={tx.pausas.pausa}>
      <Icono id="pausa" />
      <p>
        <strong>{tx.pausas.enPausa}. {activas.map((p) => `${motivo(p)}, ${periodo(p)}`).join(' · ')}</strong>
        <span className="suave">{tx.pausas.ayuda}</span>
        {error && <span role="alert" className="error">{error}</span>}
      </p>
      {dia === hoy && (
        <button className="boton" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.cambiarPausas(terminarPausas(pausas, hoy))))}>
          {tx.pausas.terminar}
        </button>
      )}
    </section>
  )
}
