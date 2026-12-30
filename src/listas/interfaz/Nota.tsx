import { memo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { useCambio } from '../../componentes/cambio'
import { useEstilo } from '../../tema/estilo'
import { decirNota, mediasEstrellas, mostrarNota } from '../campos'
import { ESTRELLAS } from '../dibujos'
import type { Escala } from '../tipos'
import { tx } from '../../idioma'

const CINCO = [0, 1, 2, 3, 4] as const

function Estrella({ medias, i, gesto, espera }: { medias: number; i: number; gesto?: 'si' | 'no' | undefined; espera?: number }) {
  const { lado, hueco, izquierda, derecha } = ESTRELLAS[useEstilo()]
  return (
    <svg className="estrella" viewBox={`0 0 ${lado} ${lado}`} width="24" height="24" shapeRendering={lado === 12 ? 'crispEdges' : undefined} aria-hidden="true" data-gesto={gesto} style={{ '--espera': `${espera ?? 0}ms` } as CSSProperties}>
      <path className="estrella-hueco" d={hueco} />
      <g className="estrella-llena" data-llena={medias > i * 2}><path d={izquierda} /></g>
      <g className="estrella-llena" data-llena={medias > i * 2 + 1}><path d={derecha} /></g>
    </svg>
  )
}

/** La nota, solo para leerla. */
export const Nota = memo(function Nota({ nota, escala }: { nota: number; escala: Escala }) {
  if (escala === 'diez') return <span className="nota nota-diez" aria-label={decirNota(nota, escala)}><b>{mostrarNota(nota, escala)}</b></span>
  const medias = mediasEstrellas(nota)
  return <span className="nota" role="img" aria-label={decirNota(nota, escala)}>{CINCO.map((i) => <Estrella key={i} i={i} medias={medias} />)}</span>
})

/**
 * Se pone de un clic, arrastrando o con las flechas. Pulsar la que ya está la quita. Por fuera es un deslizador:
 * así el lector de pantalla dice «4,5 estrellas» y no diez botones.
 */
export function ElegirNota({ nota, escala, etiqueta, alCambiar }: { nota: number | null; escala: Escala; etiqueta: string; alCambiar: (nota: number | null) => void }) {
  const zona = useRef<HTMLDivElement>(null)
  const [mirada, setMirada] = useState<number | null>(null)
  const empezo = useRef<number | null>(null)
  const antes = useCambio(nota)
  const paso = escala === 'diez' ? 1 : 10
  const vista = mirada ?? nota
  const enPunto = (e: PointerEvent): number => {
    const { left, width } = zona.current!.getBoundingClientRect()
    const parte = Math.min(1, Math.max(0, (e.clientX - left) / width))
    return escala === 'diez' ? Math.round(parte * 100) : Math.max(1, Math.ceil(parte * 10)) * 10
  }
  const teclas = (e: KeyboardEvent) => {
    const ahora = nota === null ? 0 : escala === 'diez' ? nota : mediasEstrellas(nota) * 10
    const nueva: number | null | undefined = {
      ArrowRight: ahora + paso, ArrowUp: ahora + paso, ArrowLeft: ahora - paso, ArrowDown: ahora - paso, PageUp: ahora + (escala === 'diez' ? 10 : 20), PageDown: ahora - (escala === 'diez' ? 10 : 20), Home: paso, End: 100, Delete: null, Backspace: null,
    }[e.key]
    if (nueva === undefined) return
    e.preventDefault()
    alCambiar(nueva === null || nueva <= 0 ? null : Math.min(100, nueva))
  }
  const medias = vista === null ? 0 : mediasEstrellas(vista)
  const [desde, hasta] = [antes == null ? 0 : mediasEstrellas(antes), nota === null ? 0 : mediasEstrellas(nota)]
  return (
    <span className="nota-elegir" data-escala={escala} data-mirando={mirada !== null}>
      <div
        ref={zona} className="nota-zona" role="slider" tabIndex={0} aria-label={etiqueta} aria-valuemin={0} aria-valuemax={100} aria-valuenow={nota ?? 0}
        aria-valuetext={nota === null ? tx.listas.sinNota : decirNota(nota, escala)} onKeyDown={teclas}
        onPointerDown={(e) => {
          if (e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          empezo.current = enPunto(e)
          setMirada(empezo.current)
        }}
        onPointerMove={(e) => (e.pointerType === 'mouse' || empezo.current !== null) && setMirada(enPunto(e))}
        onPointerUp={(e) => {
          if (empezo.current === null) return
          const n = enPunto(e)
          // Solo se quita con un clic en el mismo sitio, no al acabar de arrastrar ahí.
          alCambiar(n === empezo.current && nota !== null && (escala === 'diez' ? n === nota : mediasEstrellas(n) === mediasEstrellas(nota)) ? null : n || null)
          empezo.current = null
          setMirada(null)
        }}
        onPointerCancel={() => { empezo.current = null; setMirada(null) }}
        onPointerLeave={() => empezo.current === null && setMirada(null)}
      >
        {escala === 'estrellas'
          ? CINCO.map((i) => {
              // Se encienden una detrás de otra desde la que había, y se apagan al revés.
              const sube = hasta > desde
              const toca = antes !== undefined && mirada === null && (sube ? i * 2 + 2 > desde && i * 2 < hasta : i * 2 + 2 > hasta && i * 2 < desde)
              return <Estrella key={i} i={i} medias={medias} gesto={toca ? (sube ? 'si' : 'no') : undefined} espera={Math.max(0, sube ? i - Math.floor(desde / 2) : Math.ceil(desde / 2) - 1 - i) * 55} />
            })
          : Array.from({ length: 10 }, (_, i) => <i key={i} className="decima" data-llena={(vista ?? 0) > i * 10} style={{ '--lleno': Math.min(1, Math.max(0, ((vista ?? 0) - i * 10) / 10)), '--i': i } as CSSProperties}><b /></i>)}
      </div>
      <span className="nota-numero" key={nota ?? 'sin'} data-gesto={antes === undefined ? undefined : 'si'}>{vista === null ? <span className="suave">{tx.listas.sinNota}</span> : mostrarNota(vista, escala)}</span>
    </span>
  )
}
