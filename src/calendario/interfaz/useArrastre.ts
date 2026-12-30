import { useCallback, useEffect, useRef, useState, type PointerEvent as Puntero } from 'react'
import type { Fecha } from '../../reloj/fechas'
import { agarre, estirarHasta, hueco, mover, soltar } from '../agenda'
import type { Evento, EventoNuevo } from '../tipos'

/** Menos que esto es un clic con mal pulso. */
const UMBRAL = 5
export const NUEVO = -1

/** `fijo` es uno que no se puede mover: al intentarlo, solo se explica. */
type Gesto = { clase: 'mover' | 'estirar'; evento: Evento } | { clase: 'crear' } | { clase: 'fijo' }

/** Lo que hay bajo el ratón: un día del mes, la fila de todo el día o una columna con horas. */
interface Sitio { dia: Fecha; zona: 'dia' | 'todo' | 'horas'; minuto: number }

function sitioEn(x: number, y: number, columna?: HTMLElement): Sitio | null {
  const e = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-zona]') ?? columna
  if (!e) return null
  const zona = e.dataset.zona as Sitio['zona']
  if (zona !== 'horas') return { dia: e.dataset.dia!, zona, minuto: 0 }
  const { top, height } = e.getBoundingClientRect()
  const desde = Number(e.dataset.desde)
  return { dia: e.dataset.dia!, zona, minuto: Math.min(1440, Math.max(desde, desde + ((y - top) / height) * (1440 - desde))) }
}

interface Hechos {
  alCambiar: (antes: Evento, despues: Evento) => void
  alCrear: (nuevo: EventoNuevo) => void
  alIntentar: () => void
}

/**
 * Con eventos de puntero y no con el arrastre del navegador, que en la ventana de Tauri no es de fiar. Mientras dura,
 * `previsto` es el evento tal como quedaría; no se guarda nada hasta soltar. Escape lo cancela.
 */
export function useArrastre({ alCambiar, alCrear, alIntentar }: Hechos) {
  const [previsto, setPrevisto] = useState<Evento | null>(null)
  const hechos = useRef({ alCambiar, alCrear, alIntentar })
  useEffect(() => { hechos.current = { alCambiar, alCrear, alIntentar } })
  const parar = useRef<(() => void) | null>(null)
  const acabaDeSoltar = useRef(false)
  useEffect(() => () => parar.current?.(), [])

  const empezar = useCallback((p: Puntero<HTMLElement>, gesto: Gesto) => {
    if (p.button !== 0) return
    p.stopPropagation()
    const [x0, y0] = [p.clientX, p.clientY]
    const columna = p.currentTarget.closest<HTMLElement>('[data-zona="horas"]') ?? undefined
    const origen = sitioEn(x0, y0, columna)
    if (!origen) return
    let ultimo: Evento | null = null
    let intentado = false

    const calcular = (x: number, y: number): Evento | null => {
      if (gesto.clase === 'crear') {
        // En su columna, aunque el ratón se vaya a la de al lado.
        const { top, height } = columna!.getBoundingClientRect()
        const desde = Number(columna!.dataset.desde)
        const minuto = Math.min(1440, Math.max(desde, desde + ((y - top) / height) * (1440 - desde)))
        return { ...hueco(origen.dia, origen.minuto, minuto), id: NUEVO }
      }
      if (gesto.clase === 'fijo') return null
      const sitio = sitioEn(x, y, gesto.clase === 'estirar' ? columna : undefined)
      if (!sitio) return ultimo
      const { evento } = gesto
      if (gesto.clase === 'estirar') return sitio.zona === 'horas' ? estirarHasta(evento, sitio.dia, sitio.minuto) : ultimo
      if (sitio.zona === 'dia') return mover(evento, sitio.dia)
      if (sitio.zona === 'todo') return mover(evento, sitio.dia, null)
      return soltar(evento, sitio.dia, sitio.minuto, origen.zona === 'horas' ? agarre(evento, origen.dia, origen.minuto) : 0)
    }
    const alMover = (e: PointerEvent) => {
      if (intentado || (!ultimo && Math.hypot(e.clientX - x0, e.clientY - y0) < UMBRAL)) return
      if (gesto.clase === 'fijo') {
        intentado = true
        hechos.current.alIntentar()
        return
      }
      document.documentElement.dataset.arrastrando = gesto.clase
      const nuevo = calcular(e.clientX, e.clientY)
      // Solo se repinta al cambiar de casilla, no con cada píxel.
      if (!nuevo || (ultimo && nuevo.fecha === ultimo.fecha && nuevo.hora === ultimo.hora && nuevo.minutos === ultimo.minutos)) return
      ultimo = nuevo
      setPrevisto(nuevo)
    }
    const acabar = () => {
      removeEventListener('pointermove', alMover)
      removeEventListener('pointerup', alSoltar)
      removeEventListener('pointercancel', acabar)
      removeEventListener('keydown', alPulsar, true)
      delete document.documentElement.dataset.arrastrando
      parar.current = null
      setPrevisto(null)
      if (ultimo || intentado) {
        // El clic que llega tras soltar no es una pulsación.
        acabaDeSoltar.current = true
        setTimeout(() => (acabaDeSoltar.current = false))
      }
    }
    const alSoltar = () => {
      const final = ultimo
      acabar()
      if (!final || gesto.clase === 'fijo') return
      if (gesto.clase === 'crear') {
        const { titulo, clase, fecha, hora, minutos, nota, tarea } = final
        hechos.current.alCrear({ titulo, clase, fecha, hora, minutos, nota, tarea })
      } else if (final.fecha !== gesto.evento.fecha || final.hora !== gesto.evento.hora || final.minutos !== gesto.evento.minutos) hechos.current.alCambiar(gesto.evento, final)
    }
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      acabar()
    }
    parar.current?.()
    parar.current = acabar
    addEventListener('pointermove', alMover)
    addEventListener('pointerup', alSoltar)
    addEventListener('pointercancel', acabar)
    addEventListener('keydown', alPulsar, true)
  }, [])

  /** Para los `onClick`: falso si ese clic es el final de un arrastre. */
  const esClic = useCallback(() => !acabaDeSoltar.current, [])
  return { previsto, empezar, esClic }
}
export type Empezar = ReturnType<typeof useArrastre>['empezar']
