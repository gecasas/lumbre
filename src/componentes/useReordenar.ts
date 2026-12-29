import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { apartar, coger, hayAlgoEnLaMano, hijosDe, medir } from './coger'
import { llevarAntes, puestoConFlecha } from './ordenar'

/** Menos que esto es un clic con mal pulso. */
const UMBRAL = 5

interface Opciones {
  /** Donde hay campos que escribir: solo se coge por el asa. */
  soloAsa?: boolean
  /** Antes de levantarlo. */
  alCoger?: () => void
}

/**
 * Los elementos llevan `data-orden` con su número y dentro un asa (`Asa`). Con el ratón se cogen también de cualquier
 * parte que no sea un control, o que lo sea con `data-coger`. `alSoltar` tiene que cambiar el orden al momento.
 */
export function useReordenar(ids: readonly number[], alSoltar: (ids: number[]) => void, { soloAsa = false, alCoger }: Opciones = {}) {
  const lista = useRef<HTMLUListElement & HTMLOListElement>(null)
  const ultimo = useRef({ ids, alSoltar })
  useEffect(() => { ultimo.current = { ids, alSoltar } })
  const parar = useRef<(() => void) | null>(null)
  useEffect(() => () => parar.current?.(), [])

  const mover = (id: number, hasta: number) => {
    const l = lista.current!
    const nuevo = ids.filter((x) => x !== id)
    nuevo.splice(hasta, 0, id)
    const hijos = hijosDe(l)
    const sitios = medir(l, hijos)
    const foco = document.activeElement as HTMLElement | null
    alCoger?.()
    flushSync(() => alSoltar(nuevo))
    // Al cambiar de sitio en la página, el navegador puede soltar el foco.
    if (foco?.isConnected && document.activeElement !== foco) foco.focus()
    apartar(l, new Map(hijos.map((h, i) => [h, sitios[i]!])))
  }

  const levantar = (cual: HTMLElement, x: number, y: number, ahora?: readonly [number, number]) => {
    const id = Number(cual.dataset.orden)
    // El clic que llega al soltar no es una pulsación.
    const tapar = (c: MouseEvent) => { c.preventDefault(); c.stopPropagation() }
    addEventListener('click', tapar, true)
    addEventListener('pointerup', () => setTimeout(() => removeEventListener('click', tapar, true)), { once: true })
    alCoger?.()
    const dejar = coger({
      lista: lista.current!, cual, x, y, ...(ahora && { ahora }),
      alSoltar({ antesDe, trasDe }) {
        parar.current = null
        const { ids, alSoltar } = ultimo.current
        // El siguiente puede no estar pintado aún: entonces cuenta el de antes.
        const otros = ids.filter((i) => i !== id)
        const nuevo = llevarAntes(ids, id, antesDe ?? (trasDe === null ? null : otros[otros.indexOf(trasDe) + 1] ?? null))
        flushSync(() => alSoltar(nuevo))
      },
    })
    parar.current = dejar
  }

  const mandos = {
    ref: lista,
    'data-cogible': soloAsa ? undefined : '',
    onPointerDown(e: PointerEvent<HTMLElement>) {
      const que = e.target as HTMLElement
      const cual = que.closest<HTMLElement>('[data-orden]')
      if (e.button !== 0 || !e.isPrimary || cual?.parentElement !== e.currentTarget) return
      const [x, y] = [e.clientX, e.clientY]
      if (que.closest('[data-asa]')) return levantar(cual, x, y)
      if (soloAsa || e.pointerType !== 'mouse') return
      const control = que.closest('button, a, input, label, textarea, select, [tabindex]')
      if (control && cual.contains(control) && !control.matches('[data-coger]')) return
      const alMover = (m: globalThis.PointerEvent) => {
        if (!m.buttons) return callar()
        if (Math.hypot(m.clientX - x, m.clientY - y) < UMBRAL) return
        callar()
        levantar(cual, x, y, [m.clientX, m.clientY])
      }
      const callar = () => {
        removeEventListener('pointermove', alMover)
        removeEventListener('pointerup', callar)
        removeEventListener('pointercancel', callar)
      }
      addEventListener('pointermove', alMover)
      addEventListener('pointerup', callar)
      addEventListener('pointercancel', callar)
    },
    onKeyDown(e: KeyboardEvent<HTMLElement>) {
      const asa = (e.target as HTMLElement).closest<HTMLElement>('[data-asa]')
      const cual = asa?.closest<HTMLElement>('[data-orden]')
      if (!asa || cual?.parentElement !== e.currentTarget || hayAlgoEnLaMano()) return
      const sitios = medir(e.currentTarget, hijosDe(e.currentTarget))
      const columnas = new Set(sitios.map((s) => Math.round(s.x / 4))).size
      const id = Number(cual.dataset.orden)
      if (!e.key.startsWith('Arrow')) return
      e.preventDefault()
      const hasta = puestoConFlecha(e.key, ids.indexOf(id), ids.length, columnas)
      if (hasta !== null) mover(id, hasta)
    },
  }
  return { mandos, mover }
}
