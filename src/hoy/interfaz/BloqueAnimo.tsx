import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useApp } from '../../estado/contexto'
import type { Tienda } from '../../estado/tienda'
import { diaSemana, aNumero, ultimosDias, type Fecha } from '../../reloj/fechas'
import { diaCorto, relativoEnFrase } from '../../reloj/textos'
import type { Animo, Nivel } from '../tipos'
import { useCambio } from '../../componentes/cambio'
import { Cara, Pila } from './Nivel'
import { tx } from '../../idioma'

const NIVELES = [1, 2, 3, 4, 5] as const

export function BloqueAnimo({ dia }: { dia: Fecha }) {
  const { tienda, animos, hoy } = useApp()
  const futuro = dia > hoy
  const anotado = animos.get(dia)
  return (
    <section className="bloque bloque-animo" aria-labelledby="t-animo">
      <h2 id="t-animo">{dia === hoy ? tx.animo.como : tx.bloques.animo}</h2>
      <div className="animo">
        <div className="animo-escalas">
          <Escala key={`a${dia}`} etiqueta={tx.animo.animo} nombres={tx.animo.niveles.animo} clase="escala-animo" valor={anotado?.animo ?? null} deshabilitado={futuro} alCambiar={(animo) => tienda.anotarAnimo(dia, { animo })} />
          <Escala key={`e${dia}`} etiqueta={tx.animo.energia} nombres={tx.animo.niveles.energia} clase="escala-energia" valor={anotado?.energia ?? null} deshabilitado={futuro} alCambiar={(energia) => tienda.anotarAnimo(dia, { energia })} />
        </div>
        <GraficaAnimo animos={animos} dia={dia} hoy={hoy} />
        <Nota key={dia} dia={dia} nota={anotado?.nota ?? ''} deshabilitada={futuro} tienda={tienda} />
      </div>
    </section>
  )
}

interface PropsEscala {
  etiqueta: string
  nombres: readonly string[]
  clase: 'escala-animo' | 'escala-energia'
  valor: Nivel | null
  deshabilitado: boolean
  alCambiar: (nivel: Nivel | null) => void
}

/** Pulsar el que ya está puesto lo quita. */
function Escala({ etiqueta, nombres, clase, valor, deshabilitado, alCambiar }: PropsEscala) {
  const antes = useCambio(valor)
  return (
    <div className={`escala ${clase}`} role="group" aria-label={etiqueta}>
      <span className="escala-titulo">{etiqueta}</span>
      {NIVELES.map((n, i) => (
        <button key={n} data-nivel={n} data-gesto={antes === undefined ? undefined : valor === n ? 'si' : antes === n ? 'no' : undefined} data-lleno={n <= (valor ?? 0)} style={{ '--espera': `${Math.max(0, n > (antes ?? 0) ? n - (antes ?? 0) - 1 : (antes ?? 0) - n) * 45}ms` } as CSSProperties} aria-pressed={valor === n} aria-label={`${etiqueta}: ${nombres[i]}`} disabled={deshabilitado} onClick={() => alCambiar(valor === n ? null : n)}>
          {clase === 'escala-animo' ? <Cara nivel={n} /> : <Pila nivel={n} antes={valor === n && antes !== undefined ? (antes ?? 0) : n} />}
          {nombres[i]}
        </button>
      ))}
    </div>
  )
}

const DIAS = 14
// Medidas en píxeles de la gráfica: cada nivel es un bloque, y cada día, dos columnas.
const [ANCHO, ALTO, PASO, HUECO] = [12, 12, 36, 3]
const FONDO = 5 * (ALTO + HUECO)
const columna = (dias: readonly Fecha[], animos: ReadonlyMap<Fecha, Animo>, cual: 'animo' | 'energia', x: number) =>
  dias.flatMap((d, i) => Array.from({ length: animos.get(d)?.[cual] ?? 0 }, (_, n) => `M${i * PASO + x} ${FONDO - (n + 1) * (ALTO + HUECO)}h${ANCHO}v${ALTO}h-${ANCHO}z`)).join('')

function GraficaAnimo({ animos, dia, hoy }: { animos: ReadonlyMap<Fecha, Animo>; dia: Fecha; hoy: Fecha }) {
  const [mirado, setMirado] = useState<Fecha | null>(null)
  const dias = useMemo(() => ultimosDias(dia, DIAS), [dia])
  const trazos = useMemo(() => [columna(dias, animos, 'animo', 3), columna(dias, animos, 'energia', 3 + ANCHO + HUECO)], [dias, animos])
  const leer = (d: Fecha) => {
    const a = animos.get(d)
    const partes = [a?.animo && tx.animo.dicho('animo', tx.animo.niveles.animo[a.animo - 1]!), a?.energia && tx.animo.dicho('energia', tx.animo.niveles.energia[a.energia - 1]!), a?.nota && tx.comun.entreComillas(a.nota)].filter(Boolean)
    return `${d === hoy ? tx.reloj.hoy : diaCorto(d)}: ${partes.join(', ') || tx.animo.sinAnotar}`
  }
  const anotados = dias.filter((d) => animos.has(d)).length
  return (
    <figure className="animo-grafica" onPointerLeave={() => setMirado(null)}>
      <svg viewBox={`0 0 ${DIAS * PASO} ${FONDO + 24}`} width={DIAS * PASO} height={FONDO + 24} shapeRendering="crispEdges" role="img" aria-label={`${tx.hoy.catorce}. ${dias.map(leer).join('. ')}`}>
        <rect y={FONDO} width={DIAS * PASO} height="3" fill="var(--linea)" />
        <path d={trazos[0]} fill="var(--h-ambar)" />
        <path d={trazos[1]} fill="var(--h-cielo)" />
        {dias.map((d, i) => (
          <g key={d} onPointerEnter={() => setMirado(d)}>
            <rect x={i * PASO} width={PASO} height={FONDO + 24} fill={mirado === d ? 'var(--texto)' : 'transparent'} fillOpacity="0.12" />
            <text x={i * PASO + 16.5} y={FONDO + 20} textAnchor="middle" className={d === hoy ? 'es-hoy' : undefined}>{tx.reloj.iniciales[diaSemana(aNumero(d))]}</text>
          </g>
        ))}
      </svg>
      <figcaption>
        {mirado ? <span className="leido">{leer(mirado)}</span>
        : anotados ? <><i className="marca-animo" />{tx.animo.animo}<i className="marca-energia" />{tx.animo.energia}<span>{dia === hoy ? tx.hoy.catorce : tx.hoy.catorceHasta(relativoEnFrase(dia, hoy))}</span></>
        : tx.animo.vacio}
      </figcaption>
    </figure>
  )
}

const ESPERA = 600

/** Se guarda al dejar de escribir, al salir del campo, al cambiar de día y al cerrar la ventana. */
function Nota({ dia, nota, deshabilitada, tienda }: { dia: Fecha; nota: string; deshabilitada: boolean; tienda: Tienda }) {
  const [borrador, setBorrador] = useState<string | null>(null)
  const pendiente = useRef<{ texto: string; reloj: ReturnType<typeof setTimeout> } | null>(null)
  const guardar = useRef(() => {
    const p = pendiente.current
    if (!p) return
    clearTimeout(p.reloj)
    pendiente.current = null
    tienda.anotarAnimo(dia, { nota: p.texto.trim() })
  })
  useEffect(() => {
    const ya = guardar.current
    addEventListener('pagehide', ya)
    return () => {
      removeEventListener('pagehide', ya)
      ya()
    }
  }, [])
  return (
    <label className="campo animo-nota">
      <span className="oculto">{tx.animo.nota}</span>
      <input
        value={borrador ?? nota}
        maxLength={500}
        disabled={deshabilitada}
        placeholder={deshabilitada ? tx.animo.notaFutura : tx.animo.notaVacia}
        onChange={(e) => {
          setBorrador(e.target.value)
          if (pendiente.current) clearTimeout(pendiente.current.reloj)
          pendiente.current = { texto: e.target.value, reloj: setTimeout(() => guardar.current(), ESPERA) }
        }}
        onBlur={() => {
          guardar.current()
          setBorrador(null)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') guardar.current()
        }}
      />
    </label>
  )
}
