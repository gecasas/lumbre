import { memo, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Asa } from '../../componentes/Asa'
import { useReordenar } from '../../componentes/useReordenar'
import { useApp, type Dialogo } from '../../estado/contexto'
import type { Tienda } from '../../estado/tienda'
import { verHabito } from '../../habitos/ayer'
import { mostrar } from '../../habitos/cantidades'
import { configVigente } from '../../habitos/cambios'
import { colorCss } from '../../habitos/colores'
import { EntradaCantidad } from '../../habitos/interfaz/EntradaCantidad'
import { RachaConFuego } from '../../habitos/interfaz/RachaConFuego'
import { evaluarRango, sePuedeMarcar } from '../../habitos/racha'
import type { Habito, Pausa } from '../../habitos/tipos'
import { Icono } from '../../navegacion/Icono'
import { sumarDias, ultimosDias, type Fecha } from '../../reloj/fechas'
import { diaCorto, relativoEnFrase } from '../../reloj/textos'
import type { Tarjeta } from '../tipos'
import { Barras14, type Barra } from './Barras14'
import { tx } from '../../idioma'

const DIAS = 14
const pieDe = (dia: Fecha, hoy: Fecha) => (dia === hoy ? tx.hoy.catorce : tx.hoy.catorceHasta(relativoEnFrase(dia, hoy)))

type Vista = { orden: number; habito: Habito } | { orden: number; suelta: Tarjeta }
const seVe = (v: Vista, dia: Fecha): boolean => ('habito' in v ? v.habito.configs.at(-1)!.activo && v.habito.configs[0]!.desde <= dia : !v.suelta.archivada)

/** Hábitos y tarjetas sueltas comparten la rejilla y pueden tener el mismo número: pares unos e impares las otras. */
const claveDe = (v: { habito: Habito } | { suelta: Tarjeta }): number => ('habito' in v ? v.habito.id * 2 : v.suelta.id * 2 + 1)

export function BloqueTarjetas({ dia }: { dia: Fecha }) {
  const { tienda, habitos, pausas, tarjetas, hoy, abrir } = useApp()
  const [organizando, setOrganizando] = useState(false)
  const todas = useMemo(
    () =>
      [
        ...habitos.filter((h) => h.enTarjeta).map((habito): Vista => ({ orden: habito.sitio ?? 0, habito })),
        ...tarjetas.map((suelta): Vista => ({ orden: suelta.orden, suelta })),
      ].sort((a, b) => a.orden - b.orden),
    [habitos, tarjetas],
  )
  const vistas = useMemo(() => todas.filter((v) => seVe(v, dia)), [todas, dia])
  const archivadas = tarjetas.filter((t) => t.archivada)
  const { mandos, mover } = useReordenar(vistas.map(claveDe), (claves) => {
    // Se numeran todas, también las que hoy no se ven: esas se quedan en su puesto y ninguna acaba en el de otra.
    const enOrden = claves.map((c) => vistas.find((v) => claveDe(v) === c)!)
    const nuevo = todas.map((v) => (seVe(v, dia) ? enOrden.shift()! : v))
    tienda.ordenarTarjetas(nuevo.map((v) => ('habito' in v ? { habito: v.habito.id } : { suelta: v.suelta.id })))
  })
  const enMano = organizando && vistas.length > 1
  return (
    <section className="bloque" aria-labelledby="t-tarjetas">
      <header className="bloque-titulo">
        <h2 id="t-tarjetas">{tx.tarjetas.titulo}</h2>
        {vistas.length > 0 && <span className="suave">{pieDe(dia, hoy)}</span>}
        <span className="bloque-acciones">
          {(vistas.length > 0 || archivadas.length > 0) && <button className="boton boton-suave" aria-pressed={organizando} onClick={() => setOrganizando(!organizando)}><Icono id={organizando ? 'hecho' : 'editar'} />{organizando ? tx.comun.listo : tx.comun.organizar}</button>}
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'tarjeta' })}><Icono id="mas" />{tx.comun.anadir}</button>
        </span>
      </header>
      {vistas.length > 0 ? (
        <ul className="tarjetas" {...(enMano && mandos)}>
          {vistas.map((v, i) => {
            const nombre = 'habito' in v ? v.habito.nombre : v.suelta.nombre
            const acciones = organizando && (
              <span className="tarjeta-organizar">
                {enMano && <Asa nombre={nombre} />}
                <button className="boton-icono" aria-label={tx.tarjetas.adelantar(nombre)} disabled={i === 0} onClick={() => mover(claveDe(v), i - 1)}><Icono id="izquierda" /></button>
                <button className="boton-icono" aria-label={tx.tarjetas.retrasar(nombre)} disabled={i === vistas.length - 1} onClick={() => mover(claveDe(v), i + 1)}><Icono id="derecha" /></button>
                <button className="boton-icono" aria-label={tx.comun.editarEste(nombre)} onClick={() => abrir('habito' in v ? { cual: 'habito', id: v.habito.id } : { cual: 'tarjeta', id: v.suelta.id })}><Icono id="editar" /></button>
              </span>
            )
            return 'habito' in v
              ? <TarjetaHabito key={`h${v.habito.id}`} habito={v.habito} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} acciones={acciones} />
              : <TarjetaSuelta key={`s${v.suelta.id}`} tarjeta={v.suelta} dia={dia} hoy={hoy} tienda={tienda} acciones={acciones} />
          })}
        </ul>
      ) : (
        <p className="suave">{tx.tarjetas.vacio}</p>
      )}
      {organizando && archivadas.length > 0 && <Archivadas tarjetas={archivadas} tienda={tienda} abrir={abrir} />}
    </section>
  )
}

function Archivadas({ tarjetas, tienda, abrir }: { tarjetas: readonly Tarjeta[]; tienda: Tienda; abrir: (d: Dialogo) => void }) {
  return (
    <>
      <h3 className="subtitulo">{tx.tarjetas.archivadas}</h3>
      <ul className="lista">
        {tarjetas.map(({ id, nombre, color, unidad, paso }) => (
          <li key={id}>
            <span>{nombre}</span>
            <button className="boton boton-suave" onClick={() => tienda.intentar((d) => d.editarTarjeta(id, { nombre, color, unidad, paso, archivada: false }))}>{tx.comun.recuperar}</button>
            <button className="boton boton-suave" onClick={() => abrir({ cual: 'tarjeta', id })}>{tx.comun.editar}</button>
          </li>
        ))}
      </ul>
    </>
  )
}

interface Comun {
  dia: Fecha
  hoy: Fecha
  tienda: Tienda
  acciones: ReactNode
}

const TarjetaHabito = memo(function TarjetaHabito({ habito: h, pausas, dia, hoy, tienda, acciones }: Comun & { habito: Habito; pausas: readonly Pausa[] }) {
  const { situacion: s, fuego } = useMemo(() => verHabito(h, pausas, dia, hoy), [h, pausas, dia, hoy])
  const barras = useMemo(
    () =>
      evaluarRango(h, pausas, sumarDias(dia, 1 - DIAS), dia, hoy).map((x): Barra => {
        const valor = h.registros.get(x.dia) ?? null
        const meta = configVigente(h, x.dia).meta
        // Con algo apuntado se ve la barra, aunque no llegue a la meta.
        const pausa = x.enPausa && !valor
        return { dia: x.dia, valor, meta, pausa, texto: `${x.dia === hoy ? tx.reloj.hoy : diaCorto(x.dia)}: ${pausa ? tx.habitos.estados.pausa : x.estado === 'sin_empezar' ? tx.habitos.estados.sin_empezar : tx.tarjetas.valorDe(mostrar(valor ?? 0), `${mostrar(meta)} ${h.unidad}`.trim()) + (x.enPausa ? tx.pausas.yEnPausa : '')}` }
      }),
    [h, pausas, dia, hoy],
  )
  const conUnidad = `${mostrar(configVigente(h, dia).meta)} ${h.unidad}`
  const [mirada, setMirada] = useState<string | null>(null)
  return (
    <li className="tarjeta" data-orden={claveDe({ habito: h })} data-pausado={s.enPausa || undefined} style={{ '--color': colorCss(h.color) } as CSSProperties}>
      <div className="tarjeta-texto">
        <h3>{h.nombre}</h3>
        <p className={mirada ? 'fila-nota leido' : s.aviso ? 'fila-riesgo' : 'fila-nota'}>
          {mirada ? mirada : s.enPausa ? <span className="en-pausa"><Icono id="pausa" />{fuego.pendienteDeAyer ? tx.pausas.pendienteAyer : tx.pausas.conMeta(conUnidad)}</span> : s.aviso ? <><Icono id="aviso" />{tx.habitos.hoyToca}</> : fuego.pendienteDeAyer ? tx.habitos.pendienteAyer : s.estado === 'libre' ? tx.habitos.noToca(conUnidad) : tx.habitos.meta(conUnidad)}
        </p>
      </div>
      <RachaConFuego fuego={fuego} habito={h} pausas={pausas} dia={dia} hoy={hoy} tienda={tienda} />
      <Barras14 barras={barras} etiqueta={h.nombre} alMirar={setMirada} />
      {acciones || <EntradaCantidad etiqueta={h.nombre} valor={h.registros.get(dia) ?? 0} paso={h.paso} deshabilitado={!sePuedeMarcar(s, h.tipo)} alCambiar={(v) => tienda.marcar(h.id, dia, v)} />}
    </li>
  )
})

const TarjetaSuelta = memo(function TarjetaSuelta({ tarjeta: t, dia, hoy, tienda, acciones }: Comun & { tarjeta: Tarjeta }) {
  const barras = useMemo(
    () =>
      ultimosDias(dia, DIAS).map((d): Barra => {
        const valor = t.apuntes.get(d) ?? null
        return { dia: d, valor, texto: `${d === hoy ? tx.reloj.hoy : diaCorto(d)}: ${valor === null ? tx.tarjetas.sinApuntar : `${mostrar(valor)} ${t.unidad}`.trim()}` }
      }),
    [t, dia, hoy],
  )
  const apuntados = barras.filter((b) => b.valor !== null)
  const media = apuntados.length ? Math.round(apuntados.reduce((a, b) => a + b.valor!, 0) / apuntados.length / 10) * 10 : null
  const valor = t.apuntes.get(dia)
  const [mirada, setMirada] = useState<string | null>(null)
  return (
    <li className="tarjeta" data-orden={claveDe({ suelta: t })} style={{ '--color': colorCss(t.color) } as CSSProperties}>
      <div className="tarjeta-texto">
        <h3>{t.nombre}</h3>
        <p className={mirada ? 'fila-nota leido' : 'fila-nota'}>{mirada ? mirada : media === null ? tx.tarjetas.sinMeta : tx.tarjetas.media(`${mostrar(media)} ${t.unidad}`)}</p>
      </div>
      <Barras14 barras={barras} etiqueta={t.nombre} alMirar={setMirada} />
      {acciones || (
        <div className="tarjeta-apunte">
          <EntradaCantidad etiqueta={t.nombre} valor={valor ?? 0} vacio={valor === undefined} paso={t.paso} deshabilitado={dia > hoy} alCambiar={(v) => tienda.apuntar(t.id, dia, v)} />
          {/* Un cero apuntado y un día sin apuntar son cosas distintas: hay que poder volver a lo segundo. */}
          {valor !== undefined && <button className="boton boton-suave" onClick={() => tienda.apuntar(t.id, dia, null)}>{tx.comun.quitar}</button>}
        </div>
      )}
    </li>
  )
})
