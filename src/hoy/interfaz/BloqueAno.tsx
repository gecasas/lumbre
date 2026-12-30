import { useEstilo } from '../../tema/estilo'
import { memo, useDeferredValue, useMemo, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react'
import { Opciones } from '../../componentes/Opciones'
import { useApp } from '../../estado/contexto'
import { franjas, nombresDe, type DiaEspecial } from '../../fechas/especiales'
import { Adorno } from '../../fechas/interfaz/Adorno'
import { Franjas } from '../../fechas/interfaz/Franjas'
import { useEspeciales } from '../../fechas/useEspeciales'
import type { Habito, Pausa } from '../../habitos/tipos'
import { Icono } from '../../navegacion/Icono'
import { aNumero, diaSemana, sumarDias, type Fecha } from '../../reloj/fechas'
import { diaCorto, fechaLarga, mesCorto, mesYAno } from '../../reloj/textos'
import { casillas, enumerar, tono, type Casilla } from '../ano'
import { tx } from '../../idioma'

const dos = (n: number) => String(n).padStart(2, '0')
const finDeMes = (ano: number, mes: number): Fecha => sumarDias(mes === 12 ? `${ano + 1}-01-01` : `${ano}-${dos(mes + 1)}-01`, -1)

const contar = (c: Casilla): string =>
  c.clase === 'pausa' ? tx.habitos.estados.pausa : c.clase === 'futuro' ? tx.habitos.estados.futuro : `${c.clase === 'vacio' ? tx.ano.nada : tx.ano.cumplidos(c.hechos, c.tocaban, c.enPausa)}${c.recaidas.length ? `. ${tx.ano.recaiste(enumerar(c.recaidas))}` : ''}`

export function BloqueAno({ dia, alIr }: { dia: Fecha; alIr: (dia: Fecha) => void }) {
  const { habitos, pausas, hoy } = useApp()
  const [vista, setVista] = useState<'ano' | 'mes'>('ano')
  /** Mes que se está mirando, `AAAA-MM`. Mientras no se toque, el del día visto. */
  const [elegido, setElegido] = useState<string | null>(null)
  const [mirada, setMirada] = useState<Casilla | null>(null)
  const mesVisto = elegido ?? dia.slice(0, 7)
  const [ano, mes] = [Number(mesVisto.slice(0, 4)), Number(mesVisto.slice(5))]
  const primero = habitos.reduce((a, h) => (h.configs[0]!.desde < a ? h.configs[0]!.desde : a), hoy)
  const mover = (salto: number) => {
    const n = ano * 12 + mes - 1 + salto * (vista === 'ano' ? 12 : 1)
    setElegido(`${Math.floor(n / 12)}-${dos((n % 12) + 1)}`)
  }
  const haySiguiente = vista === 'ano' ? ano < Number(hoy.slice(0, 4)) : mesVisto < hoy.slice(0, 7)
  const hayAnterior = vista === 'ano' ? ano > Number(primero.slice(0, 4)) : mesVisto > primero.slice(0, 7)
  const [desde, hasta] = vista === 'ano' ? [`${ano}-01-01`, `${ano}-12-31`] : [`${mesVisto}-01`, finDeMes(ano, mes)]
  const especiales = useEspeciales(desde, hasta)
  const nombres = mirada ? nombresDe(especiales.get(mirada.dia)) : []
  return (
    <section className="bloque" aria-labelledby="t-ano">
      <header className="bloque-titulo">
        <h2 id="t-ano" className="titulo-ano">{vista === 'ano' ? ano : mesYAno(desde)}</h2>
        <span className="suave" aria-hidden="true">{mirada ? `${diaCorto(mirada.dia)}: ${[...nombres, contar(mirada)].join('. ')}` : tx.ano.pulsa}</span>
        <span className="bloque-acciones">
          <button className="boton-icono" data-hacia="antes" aria-label={vista === 'ano' ? tx.ano.anterior : tx.comun.mesAnterior} disabled={!hayAnterior} onClick={() => mover(-1)}><Icono id="izquierda" /></button>
          <button className="boton-icono" data-hacia="despues" aria-label={vista === 'ano' ? tx.ano.siguiente : tx.comun.mesSiguiente} disabled={!haySiguiente} onClick={() => mover(1)}><Icono id="derecha" /></button>
          <Opciones nombre="vista-ano" etiqueta={tx.comun.vista} valor={vista} alCambiar={(v) => { setVista(v); setMirada(null) }} opciones={[['ano', tx.ano.ano], ['mes', tx.comun.mes]]} />
        </span>
      </header>
      <Rejilla
        habitos={useDeferredValue(habitos)} pausas={useDeferredValue(pausas)} desde={desde} hasta={hasta} dia={dia} hoy={hoy} vista={vista} especiales={especiales} alIr={alIr} alMirar={setMirada}
        alAmpliar={(m) => { setElegido(m); setVista('mes'); setMirada(null) }}
      />
      <p className="leyenda suave">
        {tx.ano.menos} {[0, 1, 2, 3, 4].map((t) => <i key={t} data-clase="dia" data-tono={t} />)} {tx.ano.mas}
        <span><i data-clase="pausa" /> {tx.pausas.enPausa}</span>
        {vista === 'mes' && <span><Recaida /> {tx.ano.recaisteAlgo}</span>}
        {vista === 'mes' && [...especiales.values()].some((e) => e.vacaciones.length) && <span><i className="franja-muestra" /> {tx.ano.vacaciones}</span>}
      </p>
    </section>
  )
}

/** Un aspa del color del número del día: se distingue por la forma, sobre cualquier intensidad. */
const Recaida = () => useEstilo() !== 'pixel' ? (
  <svg className="marca-recaida" viewBox="0 0 15 15" width="15" height="15" aria-hidden="true">
    <path d="M2.9 1l4.6 4.6L12.1 1 14 2.9 9.4 7.5l4.6 4.6-1.9 1.9-4.6-4.6L2.9 14 1 12.1l4.6-4.6L1 2.9z" />
  </svg>
) : (
  <svg className="marca-recaida" viewBox="0 0 5 5" width="15" height="15" shapeRendering="crispEdges" aria-hidden="true">
    <path d="M0 0h1v1h-1zM4 0h1v1h-1zM1 1h1v1h-1zM3 1h1v1h-1zM2 2h1v1h-1zM1 3h1v1h-1zM3 3h1v1h-1zM0 4h1v1h-1zM4 4h1v1h-1z" />
  </svg>
)

interface PropsRejilla {
  habitos: readonly Habito[]
  pausas: readonly Pausa[]
  desde: Fecha
  hasta: Fecha
  dia: Fecha
  hoy: Fecha
  vista: 'ano' | 'mes'
  especiales: ReadonlyMap<Fecha, DiaEspecial>
  alIr: (dia: Fecha) => void
  alMirar: (c: Casilla | null) => void
  alAmpliar: (mes: string) => void
}

/** Un solo punto de tabulación: dentro se anda con las flechas. */
const Rejilla = memo(function Rejilla({ habitos, pausas, desde, hasta, dia, hoy, vista, especiales, alIr, alMirar, alAmpliar }: PropsRejilla) {
  const lista = useMemo(() => casillas(habitos, pausas, desde, hasta, hoy), [habitos, pausas, desde, hasta, hoy])
  const hueco = diaSemana(aNumero(desde))
  const tramos = useMemo(() => (vista === 'mes' ? franjas(lista.map((c) => c.dia), especiales) : []), [vista, lista, especiales])
  const enfocable = dia >= desde && dia <= hasta ? dia : hoy >= desde && hoy <= hasta ? hoy : desde
  const casillaDe = (e: { target: EventTarget }): Casilla | undefined => {
    const i = (e.target as Element).closest<HTMLElement>('[data-i]')?.dataset.i
    return i === undefined ? undefined : lista[Number(i)]
  }
  const mirar = (e: { target: EventTarget }) => alMirar(casillaDe(e) ?? null)
  const teclas = (e: KeyboardEvent<HTMLElement>) => {
    const c = casillaDe(e)
    // En el año, cada semana es una columna; en el mes, una fila.
    const [lado, alto] = vista === 'ano' ? [7, 1] : [1, 7]
    const salto = { ArrowLeft: -lado, ArrowRight: lado, ArrowUp: -alto, ArrowDown: alto }[e.key]
    if (!c || salto === undefined) return
    e.preventDefault()
    const destino = e.currentTarget.querySelector<HTMLElement>(`[data-i="${aNumero(c.dia) - aNumero(desde) + salto}"]`)
    destino?.focus()
  }
  const comun = {
    onClick: (e: MouseEvent<HTMLElement>) => {
      const c = casillaDe(e)
      if (c) alIr(c.dia)
    },
    onPointerOver: (e: PointerEvent<HTMLElement>) => mirar(e),
    onPointerLeave: () => alMirar(null),
    onFocus: mirar,
    onKeyDown: teclas,
  }
  const casillasVistas = lista.map((c, i) => {
    const especial = especiales.get(c.dia)
    const nombres = nombresDe(especial)
    return (
    <button
      key={c.dia} data-i={i} data-clase={c.clase} data-tono={c.clase === 'dia' ? tono(c.parte) : undefined} data-hoy={c.dia === hoy || undefined}
      aria-current={c.dia === dia ? 'date' : undefined} tabIndex={c.dia === enfocable ? 0 : -1} aria-label={`${fechaLarga(c.dia)}: ${[...nombres, contar(c)].join('. ')}`}
      title={(vista === 'mes' && [...nombres, ...(c.recaidas.length ? [tx.ano.recaiste(enumerar(c.recaidas, 8))] : [])].join('\n')) || undefined}
      // En el mes todas llevan su sitio: las franjas comparten rejilla y, sin él, las empujarían.
      style={vista === 'mes' ? { gridRow: Math.floor((i + hueco) / 7) + 1, gridColumn: ((i + hueco) % 7) + 1 } : i === 0 ? { gridRowStart: hueco + 1 } : undefined}
    >
      {vista === 'mes' && <><b>{Number(c.dia.slice(8))}</b>{especial?.dibujo && <Adorno dibujo={especial.dibujo} tinta />}{c.recaidas.length > 0 && <Recaida />}{c.clase === 'dia' && <small>{c.hechos}/{c.tocaban}</small>}{c.clase === 'pausa' && <Icono id="pausa" />}</>}
    </button>
    )
  })
  if (vista === 'mes')
    return (
      <div className="mes">
        <div className="mes-dias" aria-hidden="true">{tx.reloj.iniciales.map((l, i) => <span key={i}>{l}</span>)}</div>
        <div className="mes-rejilla" role="group" aria-label={tx.ano.diasMes} data-franjas={tramos.length > 0} {...comun}>{casillasVistas}<Franjas lista={tramos} primeraFila={1} /></div>
      </div>
    )
  const semana = (f: Fecha) => Math.floor((aNumero(f) - aNumero(desde) + hueco) / 7)
  const meses = Array.from({ length: 12 }, (_, i) => `${desde.slice(0, 4)}-${dos(i + 1)}-01`)
  return (
    <div className="ano">
      <div className="ano-meses">
        {meses.map((m) => (
          <button key={m} style={{ gridColumnStart: semana(m) + 1 }} aria-label={tx.ano.ampliar(mesYAno(m))} title={tx.ano.verMes} onClick={() => alAmpliar(m.slice(0, 7))}>{mesCorto(m)}</button>
        ))}
      </div>
      <div className="ano-dias" aria-hidden="true">{tx.reloj.iniciales.map((l, i) => <span key={i}>{i % 2 ? '' : l}</span>)}</div>
      <div className="ano-rejilla" role="group" aria-label={tx.ano.diasAno} {...comun}>{casillasVistas}</div>
    </div>
  )
})

