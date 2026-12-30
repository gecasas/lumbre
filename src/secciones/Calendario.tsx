import { useEstilo, type IdEstilo } from '../tema/estilo'
import { memo, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { Opciones } from '../componentes/Opciones'
import { aHora, amontonar, colocar, comparar, fin, hueco, pausaEn, primeraHora, semanasDelMes, type Colocado } from '../calendario/agenda'
import { CLASES, colorDeEvento, Marca, MarcaDe, queEs } from '../calendario/interfaz/clases'
import { horarioDe, useAbrirEvento } from '../calendario/interfaz/TodoElDia'
import { NUEVO, useArrastre, type Empezar } from '../calendario/interfaz/useArrastre'
import type { Evento } from '../calendario/tipos'
import { sumarMeses } from '../dinero/cuentas'
import { useApp } from '../estado/contexto'
import { DIBUJOS_FECHA, type Dibujo } from '../fechas/dibujos'
import { franjas, nombresDe, partible, type DiaEspecial } from '../fechas/especiales'
import { Adorno } from '../fechas/interfaz/Adorno'
import { Franjas } from '../fechas/interfaz/Franjas'
import { Globo } from '../fechas/interfaz/Globo'
import { useEspeciales } from '../fechas/useEspeciales'
import { AvisoGoogle } from '../google/interfaz/AvisoGoogle'
import { resumenGoogle } from '../google/textos'
import { esDeGoogle, type EventoVisto } from '../google/tipos'
import { colorCss } from '../habitos/colores'
import { motivo } from '../habitos/interfaz/textosPausa'
import type { Pausa } from '../habitos/tipos'
import { EnLaSemana } from '../listas/interfaz/DelDia'
import { Icono } from '../navegacion/Icono'
import { aNumero, diaSemana, fechaLocal, sumarDias, type Fecha } from '../reloj/fechas'
import { cuandoEnFrase, diaYMes, fechaLarga, mesYAno } from '../reloj/textos'
import { tx } from '../idioma'

/** Lo que ocupa la pantalla fuera de la rejilla, para que el mes entero quepa sin desplazarse. */
const FUERA: Record<IdEstilo, number> = { pixel: 246, limpio: 282, editorial: 336, tactil: 306 }
/** Lo que ocupa el número del día. */
const ALTO_NUMERO: Record<IdEstilo, number> = { pixel: 33, limpio: 39, editorial: 44, tactil: 36 }
const [ALTO_ETIQUETA, ALTO_MINIMO] = [27, 96]
/** Hasta este ancho mandan las reglas de ventana estrecha de `calendario.css`. */
const ESTRECHA = 1000
const alRedimensionar = (f: () => void) => {
  addEventListener('resize', f)
  return () => removeEventListener('resize', f)
}
const color = (e: EventoVisto) => ({ '--color': colorDeEvento(e) }) as CSSProperties
const colorDe = (d: Dibujo) => ({ '--color': `var(--h-${DIBUJOS_FECHA[d].color})` }) as CSSProperties
const lunesDe = (f: Fecha): Fecha => sumarDias(f, -diaSemana(aNumero(f)))
/** Más a la vez no se leen. Solo si hay de Google: lo de Lumbre se ve como siempre. */
const [COLUMNAS, TODO_EL_DIA] = [2, 4]
/** Lo que ocupa al lado el «+3», y la línea de Google al pie del mes. */
const [ANCHO_MONTON, ALTO_GOOGLE] = [33, 51]
const horario = (e: EventoVisto) => esDeGoogle(e) ? horarioDe(e).toLowerCase() : (e.hora ? `${e.hora} – ${fin(e).hora}` : tx.calendario.enTodoElDia)
const descripcion = (e: EventoVisto) => `${e.titulo}. ${queEs(e)}${esDeGoogle(e) ? tx.calendario.deGoogle : ''}, ${fechaLarga(e.fecha)}, ${horario(e)}${e.nota ? `. ${e.nota}` : ''}`
/** Uno sin duración se dibuja con un cuarto de hora, pero no lo dice. */
const horaFin = (e: EventoVisto) => (esDeGoogle(e) ? e.google.ocurrencia.horaFin : fin(e).hora)
const accion = (e: EventoVisto) => (esDeGoogle(e) ? tx.calendario.ver : tx.comun.editarEste)(descripcion(e))

export function Calendario({ ahora }: { ahora: Date }) {
  const { tienda, eventos: propios, google, cartero, pausas, ajustes, hoy, abrir, avisar } = useApp()
  const eventos = useMemo((): readonly EventoVisto[] => (google.eventos.length ? [...propios, ...google.eventos] : propios), [propios, google.eventos])
  const vista = ajustes.get('calendario.vista') === 'semana' ? 'semana' : 'mes'
  const [dia, setDia] = useState(hoy)
  const arrastre = useArrastre({
    alCrear: (nuevo) => abrir({ cual: 'evento', nuevo }),
    alIntentar: () => avisar({ texto: tx.google.soloSeMira }),
    alCambiar: (antes, despues) => {
      tienda.cambiarEvento(despues)
      const movido = antes.fecha !== despues.fecha || antes.hora !== despues.hora
      avisar({
        texto: movido ? tx.calendario.movido(despues.titulo, cuandoEnFrase(despues.fecha, despues.hora, hoy)) : tx.calendario.ahoraA(despues.titulo, horario(despues)),
        deshacer: () => tienda.cambiarEvento(antes),
      })
    },
  })
  const { previsto } = arrastre
  const vistos = useMemo(() => {
    if (!previsto) return eventos
    return previsto.id === NUEVO ? [...eventos, previsto] : eventos.map((e) => (e.id === previsto.id ? previsto : e))
  }, [eventos, previsto])

  const mes = `${dia.slice(0, 7)}-01`
  const lunes = lunesDe(dia)
  const domingo = sumarDias(lunes, 6)
  // De Google se lee solo una época: si se mira otra, hay que pedirla.
  const [desde, hasta] = useMemo(() => { const dias = semanasDelMes(mes); return vista === 'mes' ? [dias[0]!, dias.at(-1)!] : [lunes, domingo] }, [vista, mes, lunes, domingo])
  useEffect(() => cartero.mirar([desde, hasta]), [cartero, desde, hasta])
  useEffect(() => () => cartero.mirar(null), [cartero])
  const mover = (n: number) => setDia(vista === 'mes' ? `${sumarMeses(dia.slice(0, 7), n)}-01` : sumarDias(lunes, n * 7))
  const comun: Comun = { eventos: vistos, pausas, hoy, ...arrastre }
  return (
    <main className="contenido contenido-seccion seccion-calendario">
      <header className="bloque-titulo">
        <h1 className="titulo-fecha">{vista === 'mes' ? mesYAno(mes) : lunes.slice(0, 7) === domingo.slice(0, 7) ? `${Number(lunes.slice(8))} – ${diaYMes(domingo)}` : `${diaYMes(lunes)} – ${diaYMes(domingo)}`}</h1>
        <button className="boton-icono" data-hacia="antes" aria-label={vista === 'mes' ? tx.comun.mesAnterior : tx.comun.semanaAnterior} onClick={() => mover(-1)}><Icono id="izquierda" /></button>
        <button className="boton-icono" data-hacia="despues" aria-label={vista === 'mes' ? tx.comun.mesSiguiente : tx.comun.semanaSiguiente} onClick={() => mover(1)}><Icono id="derecha" /></button>
        <button className="boton boton-suave" onClick={() => setDia(hoy)}>{tx.calendario.irAHoy}</button>
        <span className="bloque-acciones">
          <Opciones nombre="vista" etiqueta={tx.comun.vista} valor={vista} opciones={[['mes', tx.comun.mes], ['semana', tx.comun.semana]]} alCambiar={(v) => tienda.ajustar('calendario.vista', v === 'mes' ? null : v)} />
          <button className="boton boton-principal" onClick={() => abrir({ cual: 'evento', rapido: hoy })}><Icono id="mas" />{tx.comun.anadir}</button>
        </span>
      </header>
      <AvisoGoogle />
      {vista === 'mes'
        ? <Mes {...comun} mes={mes} alVerDia={(d) => { setDia(d); tienda.ajustar('calendario.vista', 'semana') }} />
        : <Semana {...comun} lunes={lunes} ahora={ahora} />}
      <footer className="leyenda-clases suave">
        {CLASES.map((c) => <span key={c.id} style={{ '--color': `var(--h-${c.color})` } as CSSProperties}><Marca clase={c.id} />{tx.calendario.clases[c.id]}</span>)}
        <span><i />{tx.pausas.enPausa}</span>
        <button className="boton boton-suave" onClick={() => abrir({ cual: 'vacaciones' })}>{tx.fechas.anadirVacaciones}</button>
        <span className="leyenda-ayuda">{vista === 'mes' ? tx.calendario.ayudaMes : tx.calendario.ayudaSemana}</span>
      </footer>
      <PieGoogle ahora={ahora} />
    </main>
  )
}

/** Qué calendarios de Google se ven y de cuándo son. No sale si no hay ninguno. */
function PieGoogle({ ahora }: { ahora: Date }) {
  const { calendarios, google, cartero } = useApp()
  const visibles = calendarios.filter((c) => c.visible)
  if (!visibles.length) return null
  return (
    <p className="leyenda-clases leyenda-google suave">
      {visibles.map((c) => <span key={c.id} style={{ '--color': colorCss(c.color) } as CSSProperties}><Marca clase="google" />{c.nombre}</span>)}
      <span className="leyenda-ayuda" role="status">{google.actualizando ? tx.calendario.google.actualizando : resumenGoogle(calendarios, google.estados, ahora)}</span>
      <button className="boton-icono" aria-label={tx.calendario.google.actualizar} title={tx.calendario.google.actualizar} disabled={google.actualizando} onClick={() => void cartero.actualizar(true)}><Icono id="actualizar" /></button>
    </p>
  )
}

interface Comun {
  eventos: readonly EventoVisto[]
  previsto: Evento | null
  pausas: readonly Pausa[]
  hoy: Fecha
  empezar: Empezar
  esClic: () => boolean
}

function Mes({ eventos, previsto, pausas, hoy, empezar, esClic, mes, alVerDia }: Comun & { mes: Fecha; alVerDia: (d: Fecha) => void }) {
  const dias = useMemo(() => semanasDelMes(mes), [mes])
  const estilo = useEstilo()
  const alto = useSyncExternalStore(alRedimensionar, () => innerHeight)
  const estrecha = useSyncExternalStore(alRedimensionar, () => innerWidth <= ESTRECHA)
  const especiales = useEspeciales(dias[0]!, dias.at(-1)!)
  const tramos = useMemo(() => franjas(dias, especiales), [dias, especiales])
  const rejilla = useRef<HTMLDivElement>(null)
  const { abrir, calendarios } = useApp()
  const conGoogle = calendarios.some((c) => c.visible)
  // Con Google casi todos los días están llenos: mejor desplazarse un poco que ver solo «y 5 más».
  const minimo = conGoogle ? ALTO_NUMERO[estilo] + 3 * ALTO_ETIQUETA : ALTO_MINIMO
  const fila = Math.max(minimo, Math.floor((alto - FUERA[estilo] - (conGoogle ? ALTO_GOOGLE : 0)) / (dias.length / 7)))
  const caben = Math.floor((fila - ALTO_NUMERO[estilo]) / ALTO_ETIQUETA)
  const porDia = useMemo(() => {
    const m = new Map<Fecha, EventoVisto[]>()
    for (const e of eventos) if (e.fecha >= dias[0]! && e.fecha <= dias.at(-1)!) m.set(e.fecha, [...(m.get(e.fecha) ?? []), e])
    // Lo que se está arrastrando va el primero: si el día está lleno, tiene que verse igual.
    for (const l of m.values()) l.sort((a, b) => Number(b === previsto) - Number(a === previsto) || comparar(a, b))
    return m
  }, [eventos, dias, previsto])
  return (
    <div className="mes-cal" ref={rejilla}>
      {tx.reloj.dias.map((d) => <span key={d} className="mes-cal-dia" aria-label={d}>{d.slice(0, 3)}</span>)}
      {dias.map((d, i) => {
        const pausa = pausaEn(pausas, d, hoy)
        const suyos = porDia.get(d) ?? NADA
        const diciendo = pausa && (pausa.desde === d || i % 7 === 0) ? motivo(pausa) : null
        // La franja de las vacaciones ocupa el sitio de un evento en esa semana. El motivo, si no cabe junto al número, también.
        const ocupados = Number(tramos.some((t) => t.fila === Math.floor(i / 7))) + Number(estrecha && diciendo !== null)
        return (
          <DiaMes
            key={d} dia={d} alto={fila} sitio={i} fuera={d.slice(0, 7) !== mes.slice(0, 7)} hoy={hoy} eventos={suyos} especial={especiales.get(d)}
            caben={caben - ocupados} previsto={previsto?.fecha === d ? previsto : null}
            enPausa={pausa !== undefined} pausa={diciendo} empezar={empezar} esClic={esClic} alVerDia={alVerDia}
          />
        )
      })}
      <Franjas lista={tramos} primeraFila={2} alPulsar={(id) => abrir({ cual: 'vacaciones', id })} />
      <Globo en={rejilla} dias={especiales} />
    </div>
  )
}
const NADA: EventoVisto[] = []

interface PropsDia {
  dia: Fecha
  alto: number
  /** Qué casilla es, desde 0. */
  sitio: number
  fuera: boolean
  hoy: Fecha
  eventos: readonly EventoVisto[]
  caben: number
  especial: DiaEspecial | undefined
  previsto: Evento | null
  enPausa: boolean
  pausa: string | null
  empezar: Empezar
  esClic: () => boolean
  alVerDia: (d: Fecha) => void
}

function DiaMes({ dia, alto, sitio, fuera, hoy, eventos, especial, caben, previsto, enPausa, pausa, empezar, esClic, alVerDia }: PropsDia) {
  const { abrir } = useApp()
  const visibles = eventos.length > caben ? eventos.slice(0, Math.max(0, caben - 1)) : eventos
  return (
    <div
      className="dia-cal" data-zona="dia" data-dia={dia} data-fuera={fuera} data-pausa={enPausa} data-pasado={dia < hoy} data-destino={previsto !== null} data-fecha={especial?.dibujo ?? undefined}
      style={{ height: alto, gridRow: Math.floor(sitio / 7) + 2, gridColumn: (sitio % 7) + 1, ...(especial?.dibujo && colorDe(especial.dibujo)) }}
      onClick={() => esClic() && abrir({ cual: 'evento', nuevo: { titulo: '', clase: 'evento', fecha: dia, hora: null, minutos: null, nota: '', tarea: null } })}
    >
      <p className="dia-cal-numero">
        <b data-hoy={dia === hoy}>{Number(dia.slice(8))}</b>
        {pausa && <span>{pausa}</span>}
        <Icono id="mas" />
        {especial?.dibujo && <Adorno dibujo={especial.dibujo} />}
        {especial && <span className="oculto">{nombresDe(especial).join('. ')}</span>}
      </p>
      {visibles.map((e) => <Etiqueta key={e.id} evento={e} arrastrando={e === previsto} empezar={empezar} esClic={esClic} />)}
      {visibles.length < eventos.length && (
        <button className="dia-cal-mas" onClick={(e) => { e.stopPropagation(); alVerDia(dia) }}>{tx.calendario.yMas(eventos.length - visibles.length)}</button>
      )}
    </div>
  )
}

/** Un evento en una línea: en el mes y en la fila de todo el día de la semana. */
const Etiqueta = memo(function Etiqueta({ evento: e, arrastrando, empezar, esClic }: { evento: EventoVisto; arrastrando: boolean; empezar: Empezar; esClic: () => boolean }) {
  const abrirEvento = useAbrirEvento()
  return (
    <button
      className="etiqueta" data-arrastrando={arrastrando} data-fijo={esDeGoogle(e) || undefined} style={color(e)} title={descripcion(e)} aria-label={accion(e)}
      onPointerDown={(p) => empezar(p, esDeGoogle(e) ? { clase: 'fijo' } : { clase: 'mover', evento: e })}
      onClick={(c) => {
        c.stopPropagation()
        if (esClic()) abrirEvento(e)
      }}
    >
      <MarcaDe evento={e} />
      {e.hora && <b>{e.hora}</b>}
      <span>{e.titulo}</span>
    </button>
  )
})

function Semana({ eventos, previsto, pausas, hoy, empezar, esClic, lunes, ahora }: Comun & { lunes: Fecha; ahora: Date }) {
  const { abrir } = useApp()
  const [entera, setEntera] = useState(false)
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i)), [lunes])
  // Mientras se arrastra no cambia: la rejilla se movería debajo del ratón.
  const [fija, setFija] = useState(8)
  const temprana = useMemo(() => primeraHora(eventos, dias), [eventos, dias])
  if (!previsto && fija !== temprana) setFija(temprana)
  const especiales = useEspeciales(lunes, dias[6]!)
  const tramos = useMemo(() => franjas(dias, especiales), [dias, especiales])
  const primera = entera ? 0 : fija
  const horas = Array.from({ length: 24 - primera }, (_, i) => primera + i)
  const colocados = useMemo(() => dias.map((d) => {
    const todos = colocar(eventos, d)
    return todos.some((c) => esDeGoogle(c.evento)) ? amontonar(todos, COLUMNAS, previsto?.id) : { sueltos: todos, montones: [] }
  }), [eventos, dias, previsto])
  const minutoAhora = ahora.getHours() * 60 + ahora.getMinutes()
  const enPorcentaje = (m: number) => `${((m - primera * 60) / (1440 - primera * 60)) * 100}%`
  return (
    <div className="semana-cal">
      {entera || primera > 0 ? <button className="boton-icono madrugada" aria-label={entera ? tx.calendario.ocultarMadrugada : tx.calendario.verMadrugada} title={entera ? tx.calendario.ocultarMadrugada : tx.calendario.verMadrugada} onClick={() => setEntera(!entera)}><Icono id={entera ? 'abajo' : 'arriba'} /></button> : <span />}
      {dias.map((d, i) => {
        const pausa = pausaEn(pausas, d, hoy)
        return (
          <p key={d} className="semana-cal-dia" data-hoy={d === hoy} data-pasado={d < hoy}>
            {tx.reloj.dias[i]!.slice(0, 3)} <b>{Number(d.slice(8))}</b>
            {pausa && (pausa.desde === d || i === 0) && <small>{motivo(pausa)}</small>}
          </p>
        )
      })}
      {tramos.length > 0 && <div className="semana-cal-franjas"><Franjas lista={tramos} primeraFila={1} alPulsar={(id) => abrir({ cual: 'vacaciones', id })} /></div>}
      <span className="semana-cal-todo-titulo suave">{tx.calendario.todoElDia}</span>
      {dias.map((d) => (
        <div
          key={d} className="semana-cal-todo" data-zona="todo" data-dia={d} data-pausa={pausaEn(pausas, d, hoy) !== undefined}
          onClick={() => esClic() && abrir({ cual: 'evento', nuevo: { titulo: '', clase: 'evento', fecha: d, hora: null, minutos: null, nota: '', tarea: null } })}
        >
          {especiales.get(d)?.marcas.map((m) => <p key={m.nombre} className="semana-cal-fecha" title={m.nombre}><Adorno dibujo={m.dibujo} /><span>{partible(m.nombre)}</span></p>)}
          <DiaEntero dia={d} eventos={eventos} previsto={previsto} empezar={empezar} esClic={esClic} />
          <EnLaSemana dia={d} />
        </div>
      ))}
      <div className="semana-cal-horas" style={{ '--horas': horas.length } as CSSProperties}>
        {horas.map((h, i) => <span key={h} style={{ '--n': i } as CSSProperties}>{i > 0 && `${h}:00`}</span>)}
      </div>
      {dias.map((d, i) => (
        <div
          key={d} className="columna-cal" data-zona="horas" data-dia={d} data-desde={primera * 60} data-pausa={pausaEn(pausas, d, hoy) !== undefined} style={{ '--horas': horas.length } as CSSProperties}
          onPointerDown={(p) => empezar(p, { clase: 'crear' })}
          onClick={(c) => {
            if (!esClic()) return
            const { top, height } = c.currentTarget.getBoundingClientRect()
            abrir({ cual: 'evento', nuevo: hueco(d, primera * 60 + ((c.clientY - top) / height) * (1440 - primera * 60), null) })
          }}
        >
          {horas.map((h, n) => <i key={h} style={{ '--n': n } as CSSProperties} />)}
          {colocados[i]!.sueltos.filter((c) => c.hasta > primera * 60).map((c) => (
            <Bloque key={c.evento.id} colocado={c} arriba={enPorcentaje(Math.max(primera * 60, c.desde))} abajo={enPorcentaje(c.hasta)} arrastrando={c.evento === previsto} empezar={empezar} esClic={esClic} />
          ))}
          {colocados[i]!.montones.filter((m) => m.hasta > primera * 60).map((m) => {
            const [arriba, abajo] = [enPorcentaje(Math.max(primera * 60, m.desde)), enPorcentaje(m.hasta)]
            return (
              <button
                key={m.desde} className="monton-cal" aria-label={tx.calendario.verMasDel(m.cuantos, fechaLarga(d))} title={tx.calendario.verTodo}
                style={{ top: arriba, height: `calc(${abajo} - ${arriba} - 3px)`, width: ANCHO_MONTON - 3 }}
                onPointerDown={(p) => p.stopPropagation()}
                onClick={(c) => { c.stopPropagation(); abrir({ cual: 'dia', dia: d }) }}
              >+{m.cuantos}</button>
            )
          })}
          {d === fechaLocal(ahora) && minutoAhora >= primera * 60 && <span className="ahora-cal" aria-hidden="true" style={{ top: enPorcentaje(minutoAhora) }} title={aHora(minutoAhora)} />}
        </div>
      ))}
    </div>
  )
}

/** Los que duran el día entero. Si con los de Google son muchos, los que sobran se abren aparte. */
function DiaEntero({ dia, eventos, previsto, empezar, esClic }: Pick<Comun, 'eventos' | 'previsto' | 'empezar' | 'esClic'> & { dia: Fecha }) {
  const { abrir } = useApp()
  const todos = useMemo(() => eventos.filter((e) => e.fecha === dia && e.hora === null).sort((a, b) => Number(b === previsto) - Number(a === previsto) || comparar(a, b)), [eventos, dia, previsto])
  const visibles = todos.length > TODO_EL_DIA && todos.some(esDeGoogle) ? todos.slice(0, TODO_EL_DIA - 1) : todos
  return (
    <>
      {visibles.map((e) => <Etiqueta key={e.id} evento={e} arrastrando={e === previsto} empezar={empezar} esClic={esClic} />)}
      {visibles.length < todos.length && <button className="dia-cal-mas" onClick={(c) => { c.stopPropagation(); abrir({ cual: 'dia', dia }) }}>{tx.calendario.yMas(todos.length - visibles.length)}</button>}
    </>
  )
}

interface PropsBloque {
  colocado: Colocado & { junto?: boolean }
  arriba: string
  abajo: string
  arrastrando: boolean
  empezar: Empezar
  esClic: () => boolean
}

function Bloque({ colocado: { evento: e, desde, hasta, columna, columnas, junto }, arriba, abajo, arrastrando, empezar, esClic }: PropsBloque) {
  const abrirEvento = useAbrirEvento()
  const fijo = esDeGoogle(e)
  const ancho = junto ? `(100% - ${ANCHO_MONTON}px)` : '100%'
  const acabaAqui = !fijo && (hasta < 1440 || fin(e).hora === '00:00')
  return (
    <button
      className="evento-cal" data-arrastrando={arrastrando} data-corto={hasta - desde < 90} data-medio={hasta - desde < 120} data-fijo={fijo || undefined} data-estrecho={junto} title={descripcion(e)} aria-label={accion(e)}
      style={{ ...color(e), top: arriba, height: `calc(${abajo} - ${arriba} - 3px)`, left: `calc(${ancho} * ${columna / columnas} + 3px)`, width: `calc(${ancho} / ${columnas} - 6px)` }}
      onPointerDown={(p) => empezar(p, fijo ? { clase: 'fijo' } : { clase: 'mover', evento: e })}
      onClick={(c) => {
        c.stopPropagation()
        if (esClic()) abrirEvento(e)
      }}
    >
      <strong>{fijo && <MarcaDe evento={e} />}{e.titulo || tx.calendario.nuevo}</strong>
      <span>{e.hora && `${e.hora} – ${horaFin(e)}`}</span>
      {acabaAqui && <i className="tirador" onPointerDown={(p) => empezar(p, { clase: 'estirar', evento: e })} />}
    </button>
  )
}
